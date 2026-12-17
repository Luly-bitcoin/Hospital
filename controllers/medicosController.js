
import pool from "../config/db.js";
import {
    validarDNI,
    soloTexto,
    validarTelefono,
    validarFechaNacimiento,
    validarEmail,
    validarMatricula
} from "../middlewares/validaciones.js";

const validarSexo = (sexo) => ["M", "F"].includes(sexo);

export const listarMedicos = async (req, res) => {
    const [medicos] = await pool.query(`
        SELECT *
        FROM medicos
        ORDER BY apellido, nombre
    `);

    res.render("medicos/lista", { medicos });
};

export const mostrarFormulario = (req, res) => {
    res.render("medicos/nuevo");
};

export const guardarMedico = async (req, res) => {
    const {
        dni,
        nombre,
        apellido,
        sexo,
        fecha_nacimiento,
        telefono,
        localidad,
        correo_electronico,
        especialidad,
        matricula
    } = req.body;

    if (
        !validarDNI(dni) ||
        !soloTexto(nombre) ||
        !soloTexto(apellido) ||
        !validarSexo(sexo) ||
        (fecha_nacimiento && !validarFechaNacimiento(fecha_nacimiento)) ||
        (telefono && !validarTelefono(telefono)) ||
        (localidad && !soloTexto(localidad)) ||
        (correo_electronico && !validarEmail(correo_electronico)) ||
        (especialidad && !soloTexto(especialidad)) ||
        !validarMatricula(matricula)
    ) {
        return res.status(400).send("Datos inválidos");
    }

    await pool.query(`
        INSERT INTO medicos
        (
            dni,
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
            correo_electronico,
            especialidad,
            matricula
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        dni,
        nombre,
        apellido,
        sexo,
        fecha_nacimiento || null,
        telefono || null,
        localidad || null,
        correo_electronico || null,
        especialidad || null,
        matricula
    ]);

    res.redirect("/medicos");
};

export const mostrarEditarMedico = async (req, res) => {
    const { dni } = req.params;

    const [medicos] = await pool.query(`
        SELECT *,
        DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento_input
        FROM medicos
        WHERE dni = ?
    `, [dni]);

    if (medicos.length === 0) {
        return res.redirect("/medicos");
    }

    res.render("medicos/editar", {
        medico: medicos[0]
    });
};

export const editarMedico = async (req, res) => {
    const { dni } = req.params;

    const {
        nombre,
        apellido,
        sexo,
        fecha_nacimiento,
        telefono,
        localidad,
        correo_electronico,
        especialidad,
        matricula
    } = req.body;

    if (
        !validarDNI(dni) ||
        !soloTexto(nombre) ||
        !soloTexto(apellido) ||
        !validarSexo(sexo) ||
        (fecha_nacimiento && !validarFechaNacimiento(fecha_nacimiento)) ||
        (telefono && !validarTelefono(telefono)) ||
        (localidad && !soloTexto(localidad)) ||
        (correo_electronico && !validarEmail(correo_electronico)) ||
        (especialidad && !soloTexto(especialidad)) ||
        !validarMatricula(matricula)
    ) {
        const [medicos] = await pool.query(`
            SELECT *,
            DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento_input
            FROM medicos
            WHERE dni = ?
        `, [dni]);

        return res.status(400).render("medicos/editar", {
            medico: medicos[0],
            error: "Revisá los datos ingresados. Algunos campos no son válidos."
        });
    }

    await pool.query(`
        UPDATE medicos
        SET
            nombre = ?,
            apellido = ?,
            sexo = ?,
            fecha_nacimiento = ?,
            telefono = ?,
            localidad = ?,
            correo_electronico = ?,
            especialidad = ?,
            matricula = ?
        WHERE dni = ?
    `, [
        nombre,
        apellido,
        sexo,
        fecha_nacimiento || null,
        telefono || null,
        localidad || null,
        correo_electronico || null,
        especialidad || null,
        matricula,
        dni
    ]);

    res.redirect("/medicos");
};

export const buscarMedicoPorDni = async (req, res) => {
    try {
        const { dni } = req.params;

        const [medicos] = await pool.query(`
            SELECT *
            FROM medicos
            WHERE dni = ?
        `, [dni]);

        if (medicos.length === 0) {
            return res.json({ existe: false });
        }

        return res.json({
            existe: true,
            medico: medicos[0]
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({ existe: false });
    }
};

export const cambiarEstadoMedico = async (req, res) => {
    try {
        const { dni } = req.params;
        const { estado } = req.body;

        await pool.query(`
            UPDATE medicos
            SET estado = ?
            WHERE dni = ?
        `, [estado, dni]);

        res.sendStatus(200);

    } catch (error) {
        console.log(error);
        res.sendStatus(500);
    }
};



export const verMedico = async (req, res) => {
    try {
        const { dni } = req.params;

        const [medicos] = await pool.query(`
            SELECT *,
            DATE_FORMAT(fecha_nacimiento, '%d/%m/%Y')
                AS fecha_nacimiento_formateada
            FROM medicos
            WHERE dni = ?
        `, [dni]);

        if (medicos.length === 0) {
            return res.status(404).send("Médico no encontrado");
        }

        const medico = medicos[0];

        const [resultados] = await pool.query(`
            SELECT
                COUNT(DISTINCT CASE
                    WHEN estado = 'realizado'
                    THEN dni_paciente
                END) AS pacientesAtendidos,

                SUM(CASE
                    WHEN estado = 'pendiente'
                    THEN 1 ELSE 0
                END) AS turnosPendientes,

                SUM(CASE
                    WHEN estado = 'realizado'
                    THEN 1 ELSE 0
                END) AS turnosRealizados,

                SUM(CASE
                    WHEN DATE(fecha_solicitada) = CURDATE()
                    AND estado <> 'cancelado'
                    THEN 1 ELSE 0
                END) AS turnosHoy

            FROM turnos
            WHERE id_medico = ?
        `, [medico.id_medico]);

        const estadisticas = {
            pacientesAtendidos: Number(resultados[0].pacientesAtendidos) || 0,
            turnosPendientes: Number(resultados[0].turnosPendientes) || 0,
            turnosRealizados: Number(resultados[0].turnosRealizados) || 0,
            turnosHoy: Number(resultados[0].turnosHoy) || 0
        };


        const [resultadoPacientes] = await pool.query(`
            SELECT COUNT(DISTINCT actividad.dni_paciente) AS pacientesAtendidos
            FROM (
                SELECT
                    a.dni_paciente,
                    e.usuario_registra,
                    'MEDICO' AS tipo
                FROM evaluacion_medica e
                INNER JOIN admisiones a
                    ON a.id_admision = e.id_admision

                UNION ALL

                SELECT
                    a.dni_paciente,
                    e.usuario_registra,
                    'ENFERMERIA' AS tipo
                FROM evaluacion_enfermeria e
                INNER JOIN admisiones a
                    ON a.id_admision = e.id_admision
            ) AS actividad

            INNER JOIN usuarios u
                ON u.id_usuario = actividad.usuario_registra

            WHERE u.dni = CAST(? AS CHAR)
            AND (
                (u.id_rol = 3 AND actividad.tipo = 'MEDICO')
                OR
                (u.id_rol = 2 AND actividad.tipo = 'ENFERMERIA')
            )
        `, [medico.dni]);

        estadisticas.pacientesAtendidos =
            Number(resultadoPacientes[0].pacientesAtendidos) || 0;


        const [turnos] = await pool.query(`
            SELECT
                t.id_turno,

                DATE_FORMAT(
                    t.fecha_solicitada,
                    '%d/%m/%Y'
                ) AS fecha,

                DATE_FORMAT(
                    t.fecha_solicitada,
                    '%H:%i'
                ) AS hora,

                CONCAT(p.nombre, ' ', p.apellido) AS paciente,

                t.motivo,
                t.estado

            FROM turnos t

            LEFT JOIN pacientes p
                ON t.dni_paciente = p.dni

            WHERE t.id_medico = ?
              AND t.estado = 'pendiente'
              AND t.fecha_solicitada >= NOW()

            ORDER BY t.fecha_solicitada ASC

            LIMIT 10
        `, [medico.id_medico]);

        res.render("medicos/ver", {
            medico,
            estadisticas,
            turnos
        });

    } catch (error) {
        console.error("Error al consultar médico:", error);
        res.status(500).send("Error al consultar el médico");
    }
};
