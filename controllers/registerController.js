
import pool from "../config/db.js";
import bcrypt from "bcryptjs";

export const mostrarRegistro = (req, res) => {
    res.render("register/register", {
        error: null
    });
};

export const registrarUsuario = async (req, res) => {

    const conexion = await pool.getConnection();
    let transaccionIniciada = false;

    try {

        const {
            nombre,
            apellido,
            dni,
            matricula,
            especialidad,
            sexo,
            fecha_nacimiento,
            telefono,
            localidad,
            email,
            usuario,
            password,
            confirmPassword,
            rol,
            codigoRol
        } = req.body;

        if (
            !nombre ||
            !apellido ||
            !dni ||
            !email ||
            !usuario ||
            !password ||
            !confirmPassword ||
            !rol ||
            !codigoRol
        ) {
            return res.render("register/register", {
                error: "Todos los campos obligatorios deben completarse."
            });
        }

        if (
            ["MEDICO", "ENFERMERIA"].includes(rol) &&
            (
                !matricula ||
                !sexo ||
                !fecha_nacimiento ||
                !telefono ||
                !localidad
            )
        ) {
            return res.render("register/register", {
                error: "Complete todos los datos profesionales y personales."
            });
        }

        const soloTexto = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;

        if (!soloTexto.test(nombre)) {
            return res.render("register/register", {
                error: "Nombre inválido"
            });
        }

        if (!soloTexto.test(apellido)) {
            return res.render("register/register", {
                error: "Apellido inválido"
            });
        }

        if (!/^\d{7,8}$/.test(dni)) {
            return res.render("register/register", {
                error: "DNI inválido"
            });
        }

        if (password !== confirmPassword) {
            return res.render("register/register", {
                error: "Las contraseñas no coinciden"
            });
        }

        const [roles] = await conexion.query(`
            SELECT *
            FROM roles
            WHERE nombre = ?
        `, [rol]);

        if (roles.length === 0) {
            return res.render("register/register", {
                error: "Rol inválido"
            });
        }

        const idRol = roles[0].id_rol;

        const [codigos] = await conexion.query(`
            SELECT *
            FROM codigos_roles
            WHERE id_rol = ?
            AND codigo = ?
            AND activo = 1
        `, [idRol, codigoRol]);

        if (codigos.length === 0) {
            return res.render("register/register", {
                error: "Código de rol incorrecto"
            });
        }

        const [usuarios] = await conexion.query(`
            SELECT *
            FROM usuarios
            WHERE usuario = ?
            OR dni = ?
        `, [usuario, dni]);

        if (usuarios.length > 0) {
            return res.render("register/register", {
                error: "El usuario o DNI ya se encuentra registrado."
            });
        }

        const especialidadFinal =
            rol === "ENFERMERIA"
                ? "Enfermero"
                : rol === "MEDICO"
                    ? especialidad
                    : null;

        const passwordHash = await bcrypt.hash(password, 10);

        await conexion.beginTransaction();
        transaccionIniciada = true;

        await conexion.query(`
            INSERT INTO usuarios
            (
                usuario,
                password,
                nombre,
                apellido,
                sexo,
                fecha_nacimiento,
                telefono,
                localidad,
                dni,
                matricula,
                email,
                id_rol
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            usuario,
            passwordHash,
            nombre,
            apellido,
            sexo || null,
            fecha_nacimiento || null,
            telefono || null,
            localidad || null,
            dni,
            matricula || null,
            email,
            idRol
        ]);

        if (rol === "MEDICO" || rol === "ENFERMERIA") {

            const [medicos] = await conexion.query(`
                SELECT dni
                FROM medicos
                WHERE dni = ?
            `, [dni]);

            if (medicos.length === 0) {

                await conexion.query(`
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
                        matricula,
                        estado
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    dni,
                    nombre,
                    apellido,
                    sexo,
                    fecha_nacimiento,
                    telefono || null,
                    localidad || null,
                    email,
                    especialidadFinal,
                    matricula || null,
                    "activo"
                ]);

            } else if (rol === "ENFERMERIA") {

                await conexion.query(`
                    UPDATE medicos
                    SET especialidad = 'Enfermero'
                    WHERE dni = ?
                `, [dni]);

            }
        }

        await conexion.commit();
        transaccionIniciada = false;

        return res.redirect("/");

    } catch (error) {

        if (transaccionIniciada) {
            await conexion.rollback();
        }

        console.error("Error al registrar usuario:", error);

        return res.render("register/register", {
            error: "Error al registrar usuario. Verificá los datos ingresados."
        });

    } finally {
        conexion.release();
    }

};
