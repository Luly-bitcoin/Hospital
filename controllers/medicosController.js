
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
            DATE_FORMAT(fecha_nacimiento, '%d/%m/%Y') AS fecha_nacimiento_formateada
            FROM medicos
            WHERE dni = ?
        `, [dni]);

        if (medicos.length === 0) {
            return res.status(404).send("Médico no encontrado");
        }

        const medico = medicos[0];

        const estadisticas = {
            pacientesAtendidos: 0,
            turnosPendientes: 0,
            turnosRealizados: 0,
            turnosHoy: 0
        };

        res.render("medicos/ver", {
            medico,
            estadisticas,
            turnos: []
        });

    } catch (error) {
        console.error("Error al consultar médico:", error);
        res.status(500).send("Error al consultar el médico");
    }
};
