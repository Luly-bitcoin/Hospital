
import pool from "../config/db.js";


export const listarTurnos = async (req, res) => {
    try {
        const [turnos] = await pool.query(`
            SELECT
                t.*,
                p.nombre AS paciente_nombre,
                p.apellido AS paciente_apellido,
                m.nombre AS medico_nombre,
                m.apellido AS medico_apellido
            FROM turnos t
            JOIN pacientes p
                ON p.dni = t.dni_paciente
            JOIN medicos m
                ON m.id_medico = t.id_medico
            WHERE t.fecha_solicitada >= NOW()
            ORDER BY t.fecha_solicitada ASC
        `);

        turnos.forEach(turno => {
            const fecha = new Date(turno.fecha_solicitada);

            turno.fecha_formateada =
                fecha.toLocaleDateString("es-AR") +
                " - " +
                fecha.toLocaleTimeString("es-AR", {
                    hour: "2-digit",
                    minute: "2-digit"
                }) + " hs";
        });

        res.render("turnos/lista", { turnos });

    } catch (error) {
        console.error("Error al listar turnos:", error);
        res.status(500).send("Error al cargar los turnos");
    }
};



export const historialTurnos = async (req, res) => {
    try {
        let {
            buscar = "",
            desde = "",
            hasta = "",
            orden = "recientes",
            pagina = 1
        } = req.query;

        if (!["recientes", "antiguos"].includes(orden)) {
            orden = "recientes";
        }

        const validarFecha = (fecha) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
                return false;
            }

            const [anio, mes, dia] = fecha.split("-").map(Number);
            const comprobacion = new Date(Date.UTC(anio, mes - 1, dia));

            return comprobacion.getUTCFullYear() === anio &&
                comprobacion.getUTCMonth() === mes - 1 &&
                comprobacion.getUTCDate() === dia;
        };

        if (!validarFecha(desde)) desde = "";
        if (!validarFecha(hasta)) hasta = "";

        if (desde && hasta && desde > hasta) {
            [desde, hasta] = [hasta, desde];
        }

        const limite = 10;

        pagina = Math.max(1, parseInt(pagina, 10) || 1);

        let condiciones = ["t.fecha_solicitada < NOW()"];
        let parametros = [];

        if (buscar.trim()) {
            condiciones.push(`
                (
                    p.nombre LIKE ?
                    OR p.apellido LIKE ?
                    OR CONCAT(p.nombre, ' ', p.apellido) LIKE ?
                    OR CONCAT(p.apellido, ' ', p.nombre) LIKE ?
                    OR CAST(p.dni AS CHAR) LIKE ?
                    OR m.nombre LIKE ?
                    OR m.apellido LIKE ?
                    OR CONCAT(m.nombre, ' ', m.apellido) LIKE ?
                    OR CONCAT(m.apellido, ' ', m.nombre) LIKE ?
                    OR CAST(m.dni AS CHAR) LIKE ?
                )
            `);

            const termino = `%${buscar.trim()}%`;

            parametros.push(
                termino, termino, termino, termino, termino,
                termino, termino, termino, termino, termino
            );
        }

        if (desde) {
            condiciones.push("t.fecha_solicitada >= ?");
            parametros.push(`${desde} 00:00:00`);
        }

        if (hasta) {
            condiciones.push("t.fecha_solicitada < DATE_ADD(?, INTERVAL 1 DAY)");
            parametros.push(hasta);
        }

        const where = condiciones.join(" AND ");

        const [[conteo]] = await pool.query(`
            SELECT COUNT(*) AS total
            FROM turnos t
            JOIN pacientes p
                ON p.dni = t.dni_paciente
            JOIN medicos m
                ON m.id_medico = t.id_medico
            WHERE ${where}
        `, parametros);

        const totalTurnos = Number(conteo.total);

        const totalPaginas = Math.ceil(totalTurnos / limite);

        if (totalPaginas > 0 && pagina > totalPaginas) {
            pagina = totalPaginas;
        }

        const offset = (pagina - 1) * limite;

        const direccion = orden === "antiguos" ? "ASC" : "DESC";

        const [turnos] = await pool.query(`
            SELECT
                t.*,

                p.nombre AS paciente_nombre,
                p.apellido AS paciente_apellido,
                p.dni AS paciente_dni,

                m.nombre AS medico_nombre,
                m.apellido AS medico_apellido,
                m.dni AS medico_dni,

                DATE_FORMAT(
                    t.fecha_solicitada,
                    '%d/%m/%Y'
                ) AS fecha_formateada,

                TIME_FORMAT(
                    t.fecha_solicitada,
                    '%H:%i'
                ) AS hora_formateada

            FROM turnos t

            JOIN pacientes p
                ON p.dni = t.dni_paciente

            JOIN medicos m
                ON m.id_medico = t.id_medico

            WHERE ${where}

            ORDER BY t.fecha_solicitada ${direccion}

            LIMIT ? OFFSET ?
        `, [...parametros, limite, offset]);

        const crearUrlPagina = (numero) => {
            const parametrosUrl = new URLSearchParams();

            parametrosUrl.set("pagina", numero);
            parametrosUrl.set("orden", orden);

            if (buscar.trim()) parametrosUrl.set("buscar", buscar);
            if (desde) parametrosUrl.set("desde", desde);
            if (hasta) parametrosUrl.set("hasta", hasta);

            return `/turnos/historial?${parametrosUrl.toString()}`;
        };

        res.render("turnos/historial", {
            turnos,
            buscar,
            desde,
            hasta,
            orden,
            totalTurnos,
            paginaActual: pagina,
            totalPaginas,
            paginaAnteriorUrl: pagina > 1
                ? crearUrlPagina(pagina - 1)
                : null,
            paginaSiguienteUrl: pagina < totalPaginas
                ? crearUrlPagina(pagina + 1)
                : null
        });

    } catch (error) {
        console.error("Error en historial de turnos:", error);
        res.status(500).send("Error al consultar el historial");
    }
};



export const mostrarFormulario = async (req, res) => {
    try {
        const [pacientes] = await pool.query(`
            SELECT *
            FROM pacientes
            ORDER BY apellido
        `);

        const [medicos] = await pool.query(`
            SELECT *
            FROM medicos
            WHERE estado = 'activo'
            ORDER BY apellido
        `);

        res.render("turnos/nuevo", {
            pacientes,
            medicos,
            error: req.query.error || null
        });

    } catch (error) {
        console.error("Error mostrando formulario de turnos:", error);
        res.status(500).send("Error al cargar el formulario");
    }
};



export const guardarTurno = async (req, res) => {
    try {
        const {
            dni_paciente,
            id_medico,
            fecha_solicitada,
            motivo
        } = req.body;

        const ahora = new Date();
        const fechaTurno = new Date(fecha_solicitada);

        if (!fecha_solicitada || isNaN(fechaTurno.getTime())) {
            return res.redirect("/turnos/nuevo?error=fecha");
        }

        if (fechaTurno <= ahora) {
            return res.redirect("/turnos/nuevo?error=pasado");
        }

        const [[medico]] = await pool.query(`
            SELECT estado
            FROM medicos
            WHERE id_medico = ?
        `, [id_medico]);

        if (!medico || medico.estado !== "activo") {
            return res.redirect("/turnos/nuevo?error=medico");
        }

        const [turnosOcupados] = await pool.query(`
            SELECT id_turno
            FROM turnos
            WHERE id_medico = ?
              AND fecha_solicitada = ?
            LIMIT 1
        `, [id_medico, fecha_solicitada.replace("T", " ")]);

        if (turnosOcupados.length > 0) {
            return res.redirect("/turnos/nuevo?error=horario");
        }

        await pool.query(`
            INSERT INTO turnos
            (
                dni_paciente,
                id_medico,
                fecha_solicitada,
                motivo
            )
            VALUES (?, ?, ?, ?)
        `, [
            dni_paciente,
            id_medico,
            fecha_solicitada.replace("T", " "),
            motivo
        ]);

        res.redirect("/turnos");

    } catch (error) {
        console.error("Error guardando turno:", error);
        res.status(500).send("Error al guardar el turno");
    }
};