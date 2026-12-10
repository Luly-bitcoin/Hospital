import pool from "../config/db.js";

function formatearFecha(fecha) {

    if (!fecha) return "-";

    const f = new Date(fecha);

    const dia = String(f.getDate()).padStart(2, "0");
    const mes = String(f.getMonth() + 1).padStart(2, "0");
    const anio = f.getFullYear();

    const horas = String(f.getHours()).padStart(2, "0");
    const minutos = String(f.getMinutes()).padStart(2, "0");

    return `${dia}/${mes}/${anio} ${horas}:${minutos} hs`;

}

export const buscarPaciente = async (req, res) => {

    const [pacientes] = await pool.query(`
        SELECT *
        FROM pacientes
        ORDER BY apellido,nombre
    `);

    res.render("historial/buscar", {
        pacientes
    });
};


export const verHistorial = async (req, res) => {

    const dni = req.params.dni;

    // Buscar paciente
    const [pacienteRows] = await pool.query(
        `SELECT * FROM pacientes WHERE dni = ?`,
        [dni]
    );

    if (pacienteRows.length === 0) {
        return res.status(404).send("Paciente no encontrado");
    }

    const paciente = pacienteRows[0];

    // Buscar internaciones
    const [internaciones] = await pool.query(`
        SELECT
            a.*,
            al.fecha_alta,
            al.indicaciones
        FROM admisiones a
        LEFT JOIN altas al
            ON al.id_admision = a.id_admision
        WHERE a.dni_paciente = ?
        ORDER BY a.fecha_ingreso DESC
    `, [dni]);

    // Buscar evaluaciones de enfermería
    const [evaluacionesEnfermeria] = await pool.query(`
        SELECT *
        FROM evaluacion_enfermeria
        WHERE id_admision IN (
            SELECT id_admision
            FROM admisiones
            WHERE dni_paciente = ?
        )
        ORDER BY fecha_registro DESC
    `, [dni]);

    // Buscar evaluaciones médicas
    const [evaluacionesMedicas] = await pool.query(`
        SELECT *
        FROM evaluacion_medica
        WHERE id_admision IN (
            SELECT id_admision
            FROM admisiones
            WHERE dni_paciente = ?
        )
        ORDER BY fecha_registro DESC
    `, [dni]);

    // Asociar las evaluaciones a cada internación
    internaciones.forEach(item => {

        item.fecha_ingreso_formateada = formatearFecha(item.fecha_ingreso);
        item.fecha_alta = formatearFecha(item.fecha_alta);

        item.evaluaciones_enfermeria = evaluacionesEnfermeria
            .filter(e => e.id_admision === item.id_admision)
            .map(e => ({
                ...e,
                fecha_formateada: formatearFecha(e.fecha_registro)
            }));

        item.evaluaciones_medicas = evaluacionesMedicas
            .filter(e => e.id_admision === item.id_admision)
            .map(e => ({
                ...e,
                fecha_formateada: formatearFecha(e.fecha_registro)
            }));

    });

    res.render("historial/ver", {
        paciente,
        internaciones
    });
};