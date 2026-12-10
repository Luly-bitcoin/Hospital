import pool from "../config/db.js";


export const listarPacientes = async (req, res) => {

    const [pacientes] = await pool.query(`
        SELECT
            a.id_admision,
            p.dni,
            p.nombre,
            p.apellido,
            a.fecha_ingreso,
            COUNT(e.id_eval_med) AS total_evaluaciones
        FROM admisiones a
        JOIN pacientes p
            ON p.dni = a.dni_paciente
        LEFT JOIN evaluacion_medica e
            ON e.id_admision = a.id_admision
        WHERE a.estado = 'activa'
        GROUP BY
            a.id_admision,
            p.nombre,
            p.apellido,
            a.fecha_ingreso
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

    res.render("medico/lista", {
        pacientes
    });
};

export const mostrarEvaluacion = async (req, res) => {

    const { id } = req.params;

    const [admision] = await pool.query(`
        SELECT
            a.id_admision,
            p.nombre,
            p.apellido
        FROM admisiones a
        JOIN pacientes p
            ON p.dni = a.dni_paciente
        WHERE a.id_admision=?
    `,[id]);

    res.render("medico/evaluaciones", {
        admision: admision[0]
    });
};

export const guardarEvaluacion = async (req, res) => {

    const {
        id_admision,
        diagnostico,
        estudios,
        tratamiento,
        evolucion
    } = req.body;

    await pool.query(`
        INSERT INTO evaluacion_medica
        (
            id_admision,
            diagnostico,
            estudios,
            tratamiento,
            evolucion
        )
        VALUES (?, ?, ?, ?, ?)
    `,[
        id_admision,
        diagnostico,
        estudios,
        tratamiento,
        evolucion
    ]);

    res.redirect("/medico");
};

export const verHistorial = async (req, res) => {

    const { id } = req.params;

    const [admision] = await pool.query(`
        SELECT
            a.id_admision,
            a.fecha_ingreso,
            p.nombre,
            p.apellido,
            p.dni
        FROM admisiones a
        JOIN pacientes p
            ON p.dni = a.dni_paciente
        WHERE a.id_admision = ?
    `, [id]);

    if (admision.length === 0) {
        return res.status(404).send("Internación no encontrada");
    }

    const [evaluaciones] = await pool.query(`
        SELECT
            id_eval_med,
            diagnostico,
            estudios,
            tratamiento,
            evolucion,
            fecha_registro
        FROM evaluacion_medica
        WHERE id_admision = ?
        ORDER BY fecha_registro DESC
    `, [id]);

    evaluaciones.forEach(evaluacion => {

        const fecha = new Date(evaluacion.fecha_registro);

        evaluacion.fecha_formateada =
            fecha.toLocaleDateString("es-AR") +
            " - " +
            fecha.toLocaleTimeString("es-AR", {
                hour: "2-digit",
                minute: "2-digit"
            }) +
            " hs";

    });

    res.render("medico/historial", {
        admision: admision[0],
        evaluaciones
    });
};