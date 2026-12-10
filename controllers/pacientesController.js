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

    res.render("pacientes/agregar");
};

export const agregarPaciente = async (req, res) => {

    const {
        dni,
        nombre,
        apellido,
        sexo,
        fecha_nacimiento,
        telefono,
        localidad
    } = req.body;

    if(!validarDNI(dni) || !soloTexto(nombre) || !soloTexto(apellido) || !validarFechaNacimiento(fecha_nacimiento) || !validarTelefono(telefono) || !validarLocalidad(localidad)) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    const [pacientes] = await pool.query(`
        SELECT *
        FROM pacientes
        WHERE dni = ?
    `, [dni]);

    if(pacientes.length > 0){

        return res.render("pacientes/agregar",{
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
            edad
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
        `,
        [
            dni,
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad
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
        localidad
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
            localidad = ?
        WHERE dni = ?
        `,
        [
            nombre,
            apellido,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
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
                fecha_nacimiento,
                telefono,
                localidad
            FROM pacientes
            WHERE dni = ?
        `, [dni]);

        if (pacientes.length > 0) {
            return res.json({
                encontrado: true,
                yaEsPaciente: true,
                mensaje: "Esta persona ya está registrada como paciente."
            });
        }

        const [medicos] = await pool.query(`
            SELECT
                dni,
                nombre,
                apellido,
                sexo,
                fecha_nacimiento,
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
                fecha_nacimiento,
                telefono,
                localidad
            FROM usuarios
            WHERE dni = ?
        `, [dni]);

        const medico = medicos[0];
        const usuario = usuarios[0];

        if (!medico && !usuario) {
            return res.json({
                encontrado: false,
                yaEsPaciente: false,
                mensaje: "No encontramos a esta persona. Podés completar sus datos manualmente."
            });
        }

        const persona = {
            dni,
            nombre: medico?.nombre || usuario?.nombre || "",
            apellido: medico?.apellido || usuario?.apellido || "",
            sexo: medico?.sexo || usuario?.sexo || "",
            fecha_nacimiento: medico?.fecha_nacimiento || usuario?.fecha_nacimiento || "",
            telefono: medico?.telefono || usuario?.telefono || "",
            localidad: medico?.localidad || usuario?.localidad || ""
        };

        return res.json({
            encontrado: true,
            yaEsPaciente: false,
            origen: medico && usuario
                ? "médico y usuario"
                : medico
                    ? "médico"
                    : "usuario",
            mensaje: "Persona encontrada. Se completaron sus datos.",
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
