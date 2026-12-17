
import pool from "../config/db.js";
import {
    soloTexto,
    validarDNI,
    validarTelefono,
    validarFechaNacimiento,
    validarLocalidad,
} from "../middlewares/validaciones.js";

export const listarPacientes = async (req, res) => {

    const [pacientes] = await pool.query(
        "SELECT * FROM pacientes"
    );

    res.render("pacientes/lista", {
        pacientes
    });
};

export const mostrarAgregar = (req, res) => {

    res.render("pacientes/agregar", {
        error: null
    });
};

export const agregarPaciente = async (req, res) => {

    const {
        dni,
        nombre,
        apellido,
        sexo,
        fecha_nacimiento,
        telefono,
        localidad,
        cobertura_medica
    } = req.body;

    if(!validarDNI(dni) || !soloTexto(nombre) || !soloTexto(apellido) || !validarFechaNacimiento(fecha_nacimiento) || !validarTelefono(telefono) || !validarLocalidad(localidad)) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    const [internaciones] = await pool.query(`
        SELECT a.id_admision
        FROM admisiones a
        LEFT JOIN camas c ON c.id_cama = a.id_cama
        WHERE a.dni_paciente = ?
        AND (
            (a.estado = 'activa' AND a.fecha_egreso IS NULL)
            OR c.estado = 'ocupada'
        )
        LIMIT 1
    `, [dni]);

    if (internaciones.length > 0) {
        return res.status(400).render("pacientes/agregar", {
            error: "PACIENTE EN INTERNACION. No se puede registrar nuevamente."
        });
    }

    const [pacientes] = await pool.query(`
        SELECT *
        FROM pacientes
        WHERE dni = ?
    `, [dni]);

    if(pacientes.length > 0){

        return res.status(400).render("pacientes/agregar", {
            error: "Ya existe un paciente registrado con ese DNI."
        });

    }

    await pool.query(
        `
        INSERT INTO pacientes
        (
            dni,
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
            cobertura_medica,
            edad
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
        `,
        [
            dni,
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
            cobertura_medica?.trim() || null
        ]
    );

    res.redirect("/pacientes");
};

export const mostrarEditar = async (req, res) => {

    const { dni } = req.params;

    const [pacientes] = await pool.query(
        "SELECT * FROM pacientes WHERE dni = ?",
        [dni]
    );

    if (pacientes.length === 0) {
        return res.redirect("/pacientes");
    }

    res.render("pacientes/editar", {
        paciente: pacientes[0]
    });
};

export const editarPaciente = async (req, res) => {

    const { dni } = req.params;

    const {
        nombre,
        apellido,
        sexo,
        fecha_nacimiento,
        telefono,
        localidad,
        cobertura_medica
    } = req.body;

    if(!validarDNI(dni) || !soloTexto(nombre) || !soloTexto(apellido) || !validarFechaNacimiento(fecha_nacimiento) || !validarTelefono(telefono) || !validarLocalidad(localidad)) {
         return res.status(400).json({ error: "Datos inválidos" });
    }

    await pool.query(
        `
        UPDATE pacientes
        SET
            nombre = ?,
            apellido = ?,
            sexo = ?,
            fecha_nacimiento = ?,
            telefono = ?,
            localidad = ?,
            cobertura_medica = ?
        WHERE dni = ?
        `,
        [
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
            cobertura_medica?.trim() || null,
            dni
        ]
    );

    res.redirect("/pacientes");
};


export const buscarPersonaPorDni = async (req, res) => {
    try {
        const { dni } = req.params;

        if (!validarDNI(dni)) {
            return res.status(400).json({
                encontrado: false,
                mensaje: "El DNI ingresado no es válido."
            });
        }

        const [pacientes] = await pool.query(`
            SELECT
                dni,
                nombre,
                apellido,
                sexo,
                DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
                telefono,
                localidad,
                cobertura_medica
            FROM pacientes
            WHERE dni = ?
        `, [dni]);

        const [medicos] = await pool.query(`
            SELECT
                dni,
                nombre,
                apellido,
                sexo,
                DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
                telefono,
                localidad
            FROM medicos
            WHERE dni = ?
        `, [dni]);

        const [usuarios] = await pool.query(`
            SELECT
                dni,
                nombre,
                apellido,
                sexo,
                DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
                telefono,
                localidad
            FROM usuarios
            WHERE dni = ?
        `, [dni]);

        const paciente = pacientes[0];
        const medico = medicos[0];
        const usuario = usuarios[0];

        const personaEncontrada = paciente || medico || usuario;

        if (!personaEncontrada) {
            return res.json({
                encontrado: false,
                yaEsPaciente: false,
                enInternacion: false,
                mensaje: "No encontramos a esta persona. Podés completar sus datos manualmente."
            });
        }

        let enInternacion = false;

        if (paciente) {
            const [internaciones] = await pool.query(`
                SELECT a.id_admision
                FROM admisiones a
                LEFT JOIN camas c ON c.id_cama = a.id_cama
                WHERE a.dni_paciente = ?
                AND (
                    (a.estado = 'activa' AND a.fecha_egreso IS NULL)
                    OR c.estado = 'ocupada'
                )
                LIMIT 1
            `, [dni]);

            enInternacion = internaciones.length > 0;
        }

        const persona = {
            dni: personaEncontrada.dni,
            nombre: personaEncontrada.nombre || "",
            apellido: personaEncontrada.apellido || "",
            sexo: personaEncontrada.sexo || "",
            fecha_nacimiento: personaEncontrada.fecha_nacimiento || "",
            telefono: personaEncontrada.telefono || "",
            localidad: personaEncontrada.localidad || "",
            cobertura_medica: personaEncontrada.cobertura_medica || ""
        };

        return res.json({
            encontrado: true,
            yaEsPaciente: !!paciente,
            enInternacion,
            origen: paciente
                ? "paciente"
                : medico
                    ? "médico"
                    : "usuario",
            mensaje: enInternacion
                ? "PACIENTE EN INTERNACION. No se puede realizar un nuevo registro."
                : paciente
                    ? "Esta persona ya está registrada como paciente."
                    : "Persona encontrada. Se completaron sus datos.",
            persona
        });

    } catch (error) {
        console.error("Error al buscar persona por DNI:", error);

        return res.status(500).json({
            encontrado: false,
            mensaje: "Ocurrió un error al buscar el DNI."
        });
    }
};

export const buscarCoberturas = async (req, res) => {
    try {
        const busqueda = req.query.q?.trim();

        if (!busqueda || busqueda.length < 1) {
            return res.json([]);
        }

        const [coberturas] = await pool.query(`
            SELECT
                id_cobertura,
                nombre,
                tipo
            FROM coberturas_medicas
            WHERE activo = 1
            AND nombre LIKE ?
            ORDER BY
                CASE
                    WHEN nombre LIKE ? THEN 0
                    ELSE 1
                END,
                nombre ASC
            LIMIT 10
        `, [
            `%${busqueda}%`,
            `${busqueda}%`
        ]);

        res.json(coberturas);

    } catch (error) {
        console.error("Error al buscar coberturas:", error);
        res.status(500).json({
            error: "No se pudieron buscar las obras sociales."
        });
    }
};