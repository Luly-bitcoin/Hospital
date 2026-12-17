
import pool from "../config/db.js";

const catalogos = {
    antecedentes: {
        tabla: "catalogo_antecedentes",
        id: "id_antecedente"
    },
    alergias: {
        tabla: "catalogo_alergias",
        id: "id_alergia"
    },
    medicamentos: {
        tabla: "catalogo_medicamentos",
        id: "id_medicamento"
    }
};


export const listarPacientesInternados = async (req, res) => {

    try {
        const [pacientes] = await pool.query(`
            SELECT
                a.id_admision,
                p.dni,
                p.nombre,
                p.apellido,
                a.fecha_ingreso,
                a.estado,
                COUNT(e.id_admision) AS total_evaluaciones
            FROM admisiones a
            JOIN pacientes p
                ON p.dni = a.dni_paciente
            LEFT JOIN evaluacion_enfermeria e
                ON e.id_admision = a.id_admision
            WHERE a.estado = 'activa'
            GROUP BY
                a.id_admision,
                p.dni,
                p.nombre,
                p.apellido,
                a.fecha_ingreso,
                a.estado
            ORDER BY a.fecha_ingreso DESC
        `);

        pacientes.forEach(paciente => {
            const fecha = new Date(paciente.fecha_ingreso);

            paciente.fecha_formateada =
                fecha.toLocaleDateString("es-AR") +
                " - " +
                fecha.toLocaleTimeString("es-AR", {
                    hour: "2-digit",
                    minute: "2-digit"
                }) +
                " hs";
        });

        res.render("enfermeria/lista", { pacientes });

    } catch (error) {
        console.error("Error listando pacientes:", error);
        res.status(500).send("Error al listar pacientes");
    }
};


export const mostrarEvaluacion = async (req, res) => {
    try {
        const { id } = req.params;

        const [admision] = await pool.query(`
            SELECT
                a.id_admision,
                a.motivo,
                p.dni,
                p.nombre,
                p.apellido
            FROM admisiones a
            JOIN pacientes p
                ON p.dni = a.dni_paciente
            WHERE a.id_admision = ?
        `, [id]);

        if (!admision.length) {
            return res.status(404).send("Admisión no encontrada");
        }

        const dni = admision[0].dni;

        const [permanente] = await pool.query(`
            SELECT
                antecedentes,
                alergias,
                medicamentos,
                grupo_sanguineo
            FROM evaluacion_permanente
            WHERE dni = ?
            LIMIT 1
        `, [dni]);

        res.render("enfermeria/evaluaciones", {
            admision: admision[0],
            permanente: permanente[0] || null
        });

    } catch (error) {
        console.error("Error mostrando evaluación:", error);
        res.status(500).send("Error al mostrar la evaluación");
    }
};


export const buscarCatalogo = async (req, res) => {

    try {
        const { tipo } = req.params;
        const { buscar } = req.query;

        const catalogo = catalogos[tipo];

        if (!catalogo) {
            return res.status(400).json({
                error: "Catálogo no válido"
            });
        }

        const termino = String(buscar || "").trim();

        if (!termino) {
            return res.json([]);
        }

        const [resultados] = await pool.query(`
            SELECT
                ${catalogo.id} AS id,
                nombre
            FROM ${catalogo.tabla}
            WHERE activo = 1
            AND nombre LIKE ?
            ORDER BY nombre ASC
            LIMIT 10
        `, [`%${termino}%`]);

        res.json(resultados);

    } catch (error) {
        console.error("Error buscando catálogo:", error);

        res.status(500).json({
            error: "Error al buscar"
        });
    }
};


export const agregarCatalogo = async (req, res) => {

    try {
        const { tipo } = req.params;
        const catalogo = catalogos[tipo];

        if (!catalogo) {
            return res.status(400).json({
                error: "Catálogo no válido"
            });
        }

        const nombre = String(req.body.nombre || "")
            .trim()
            .replace(/\s+/g, " ");

        if (!nombre || nombre.length > 150) {
            return res.status(400).json({
                error: "El nombre debe tener entre 1 y 150 caracteres"
            });
        }

        await pool.query(`
            INSERT IGNORE INTO ${catalogo.tabla}
            (nombre)
            VALUES (?)
        `, [nombre]);

        const [resultado] = await pool.query(`
            SELECT
                ${catalogo.id} AS id,
                nombre
            FROM ${catalogo.tabla}
            WHERE nombre = ?
            LIMIT 1
        `, [nombre]);

        if (!resultado.length) {
            return res.status(500).json({
                error: "No se pudo recuperar el elemento"
            });
        }

        res.json({
            success: true,
            elemento: resultado[0]
        });

    } catch (error) {
        console.error("Error agregando al catálogo:", error);

        res.status(500).json({
            error: "No se pudo agregar el elemento"
        });
    }
};


export const guardarEvaluacion = async (req, res) => {

    const conexion = await pool.getConnection();

    try {
        const {
            id_admision,
            antecedentes,
            alergias,
            medicamentos,
            grupo_sanguineo,
            temperatura,
            frecuencia_cardiaca,
            frecuencia_respiratoria,
            presion
        } = req.body;

        await conexion.beginTransaction();

        const [admision] = await conexion.query(`
            SELECT dni_paciente
            FROM admisiones
            WHERE id_admision = ?
            FOR UPDATE
        `, [id_admision]);

        if (!admision.length) {
            await conexion.rollback();
            return res.status(404).send("Admisión no encontrada");
        }

        const dni = admision[0].dni_paciente;

        const datosPermanentes = [
            antecedentes || "",
            alergias || "",
            medicamentos || ""
        ];

        const tieneDatosPermanentes = datosPermanentes.some(
            dato => dato.trim() !== ""
        );

        const tiposSangreValidos = [
            "A+", "A-", "B+", "B-",
            "AB+", "AB-", "O+", "O-"
        ];

        const tipoSangreFinal = tiposSangreValidos.includes(grupo_sanguineo)
            ? grupo_sanguineo
            : null;

        if (tieneDatosPermanentes || tipoSangreFinal) {

            await conexion.query(`
                INSERT INTO evaluacion_permanente
                (
                    dni,
                    antecedentes,
                    alergias,
                    medicamentos,
                    grupo_sanguineo
                )
                VALUES (?, ?, ?, ?, ?)

                ON DUPLICATE KEY UPDATE
                    grupo_sanguineo = COALESCE(
                        VALUES(grupo_sanguineo),
                        grupo_sanguineo
                    )
            `, [
                dni,
                ...datosPermanentes,
                tipoSangreFinal
            ]);
        }

        await conexion.query(`
            INSERT INTO evaluacion_enfermeria
            (
                id_admision,
                antecedentes,
                alergias,
                medicamentos,
                motivo_internacion,
                signos_vitales_temp,
                signos_vitales_fc,
                signos_vitales_fr,
                signos_vitales_pa,
                fecha_registro,
                usuario_registra
            )
            VALUES (?, '', '', '', '', ?, ?, ?, ?, NOW(), ?)
        `, [
            id_admision,
            temperatura || null,
            frecuencia_cardiaca || null,
            frecuencia_respiratoria || null,
            presion || "",
            req.session.usuario.id_usuario
        ]);

        await conexion.commit();

        res.redirect("/enfermeria");

    } catch (error) {
        await conexion.rollback();

        console.error("Error guardando evaluación:", error);

        res.status(500).send("Error al guardar la evaluación");

    } finally {
        conexion.release();
    }
};


export const mostrarEdicionEvaluacion = async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioId = req.session.usuario.id_usuario;

        const [evaluaciones] = await pool.query(
            `
            SELECT
                e.*,
                a.dni_paciente,
                p.nombre,
                p.apellido,
                p.dni
            FROM evaluacion_enfermeria e
            INNER JOIN admisiones a
                ON a.id_admision = e.id_admision
            INNER JOIN pacientes p
                ON p.dni = a.dni_paciente
            WHERE e.id_eval_enf = ?
            AND e.usuario_registra = ?
            `,
            [id, usuarioId]
        );

        if (evaluaciones.length === 0) {
            return res.status(403).render("error/acceso-denegado");
        }

        const evaluacion = evaluaciones[0];

        const [permanente] = await pool.query(
            `
            SELECT *
            FROM evaluacion_permanente
            WHERE dni = ?
            `,
            [evaluacion.dni_paciente]
        );

        res.render("enfermeria/editar-enfermeria", {
            evaluacion,
            permanente: permanente[0] || null,
            paciente: evaluacion
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cargar la evaluación.");
    }
};


export const guardarEdicionEvaluacion = async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioId = req.session.usuario.id_usuario;

        const {
            motivo_internacion,
            signos_vitales_temp,
            signos_vitales_fc,
            signos_vitales_fr,
            signos_vitales_pa
        } = req.body;

        const [resultado] = await pool.query(
            `
            UPDATE evaluacion_enfermeria
            SET
                motivo_internacion = ?,
                signos_vitales_temp = ?,
                signos_vitales_fc = ?,
                signos_vitales_fr = ?,
                signos_vitales_pa = ?
            WHERE id_eval_enf = ?
            AND usuario_registra = ?
            `,
            [
                motivo_internacion,
                signos_vitales_temp,
                signos_vitales_fc,
                signos_vitales_fr,
                signos_vitales_pa,
                id,
                usuarioId
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(403).render("error/acceso-denegado");
        }

        const [datos] = await pool.query(
            `
            SELECT a.dni_paciente
            FROM evaluacion_enfermeria e
            INNER JOIN admisiones a
                ON a.id_admision = e.id_admision
            WHERE e.id_eval_enf = ?
            `,
            [id]
        );

        if (datos.length === 0) {
            return res.status(404).send("Evaluación no encontrada.");
        }

        res.redirect("/historial/" + datos[0].dni_paciente);

    } catch (error) {
        console.error(error);
        res.status(500).send("Error al guardar la evaluación.");
    }
};
