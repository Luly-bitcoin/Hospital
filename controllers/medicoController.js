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

    try {

        const {
            id_admision,
            diagnostico,
            estudios,
            tratamiento,
            evolucion
        } = req.body;

        const usuarioRegistra = req.session.usuario.id_usuario;

        await pool.query(`
            INSERT INTO evaluacion_medica
            (
                id_admision,
                diagnostico,
                estudios,
                tratamiento,
                evolucion,
                fecha_registro,
                usuario_registra
            )
            VALUES (?, ?, ?, ?, ?, NOW(), ?)
        `, [
            id_admision,
            diagnostico,
            estudios,
            tratamiento,
            evolucion,
            usuarioRegistra
        ]);

        res.redirect("/medico");

    } catch (error) {

        console.error("Error guardando evaluación médica:", error);

        res.status(500).send("Error al guardar la evaluación médica");
    }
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
            FROM evaluacion_medica e
            INNER JOIN admisiones a
                ON a.id_admision = e.id_admision
            INNER JOIN pacientes p
                ON p.dni = a.dni_paciente
            WHERE e.id_eval_med = ?
            AND e.usuario_registra = ?
            `,
            [id, usuarioId]
        );

        if (evaluaciones.length === 0) {
            return res.status(403).render("error/acceso-denegado");
        }

        const evaluacion = evaluaciones[0];

        res.render("medico/editar-medico", {
            evaluacion,
            paciente: evaluacion
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cargar la evaluación médica.");
    }
};


export const guardarEdicionEvaluacion = async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioId = req.session.usuario.id_usuario;

        const {
            diagnostico,
            estudios,
            tratamiento,
            evolucion
        } = req.body;

        const [resultado] = await pool.query(
            `
            UPDATE evaluacion_medica
            SET
                diagnostico = ?,
                estudios = ?,
                tratamiento = ?,
                evolucion = ?
            WHERE id_eval_med = ?
            AND usuario_registra = ?
            `,
            [
                diagnostico,
                estudios,
                tratamiento,
                evolucion,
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
            FROM evaluacion_medica e
            INNER JOIN admisiones a
                ON a.id_admision = e.id_admision
            WHERE e.id_eval_med = ?
            `,
            [id]
        );

        if (datos.length === 0) {
            return res.status(404).send("Evaluación no encontrada.");
        }

        res.redirect("/historial/" + datos[0].dni_paciente);

    } catch (error) {
        console.error(error);
        res.status(500).send("Error al guardar la evaluación médica.");
    }
};
