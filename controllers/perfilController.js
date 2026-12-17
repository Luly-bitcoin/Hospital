import pool from "../config/db.js";
import bcrypt from "bcryptjs";

export const mostrarPerfil = async (req, res) => {
    try {
        const idUsuario = req.session.usuario.id_usuario;

        const [usuarios] = await pool.query(`
            SELECT
                u.*,
                r.nombre AS rol,
                DATE_FORMAT(u.fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento_form
            FROM usuarios u
            JOIN roles r ON u.id_rol = r.id_rol
            WHERE u.id_usuario = ?
        `, [idUsuario]);

        if (usuarios.length === 0) {
            return res.redirect("/dashboard");
        }

        res.render("perfil/perfil", {
            usuario: usuarios[0],
            error: null
        });

    } catch (error) {
        console.log(error);
        res.redirect("/dashboard");
    }
};

export const mostrarVistaPassword = (req,res)=>{

    res.render(
        "perfil/cambiar-password",
        {
            error:null,
            success:null
        }
    );

};

export const mostrarVistaRol = async(req,res)=>{

    const idUsuario =
    req.session.usuario.id_usuario;

    const [usuarios] =
    await pool.query(`
        SELECT
            u.*,
            r.nombre AS rol
        FROM usuarios u
        JOIN roles r
            ON u.id_rol = r.id_rol
        WHERE u.id_usuario = ?
    `,[idUsuario]);

    res.render(
        "perfil/cambiar-rol",
        {
            usuario:usuarios[0],
            error:null,
            success:null
        }
    );

};

export const cambiarPassword = async (req, res) => {

    try {

        const {
            passwordActual,
            passwordNueva,
            confirmPassword
        } = req.body;

        const idUsuario =
            req.session.usuario.id_usuario;

        if (passwordNueva !== confirmPassword) {

            return res.render(
                "perfil/cambiar-password",
                {
                    error: "Las nuevas contraseñas no coinciden",
                    success: null
                }
            );

        }

        const [usuarios] =
            await pool.query(
                `
                SELECT *
                FROM usuarios
                WHERE id_usuario = ?
                `,
                [idUsuario]
            );

        const usuario =
            usuarios[0];

        const coincide =
            await bcrypt.compare(
                passwordActual,
                usuario.password
            );

        if (!coincide) {

            return res.render(
                "perfil/cambiar-password",
                {
                    error: "La contraseña actual es incorrecta",
                    success: null
                }
            );

        }

        const hash =
            await bcrypt.hash(
                passwordNueva,
                10
            );

        await pool.query(
            `
            UPDATE usuarios
            SET password = ?
            WHERE id_usuario = ?
            `,
            [
                hash,
                idUsuario
            ]
        );

        res.render(
            "perfil/cambiar-password",
            {
                error: null,
                success: "Contraseña actualizada correctamente"
            }
        );

    } catch (error) {

        console.log(error);

        res.render(
            "perfil/cambiar-password",
            {
                error: "Error al actualizar contraseña",
                success: null
            }
        );

    }

};

export const cambiarRol = async (req, res) => {

    try {

        const {
            rol,
            codigoRol
        } = req.body;

        const idUsuario =
            req.session.usuario.id_usuario;

        const [roles] =
            await pool.query(
                `
                SELECT *
                FROM roles
                WHERE nombre = ?
                `,
                [rol]
            );

        if (roles.length === 0) {

            return res.render(
                "perfil/cambiar-rol",
                {
                    usuario: req.session.usuario,
                    error: "Rol inválido",
                    success: null
                }
            );

        }

        const idRol =
            roles[0].id_rol;

        const [codigos] =
            await pool.query(
                `
                SELECT *
                FROM codigos_roles
                WHERE id_rol = ?
                AND codigo = ?
                AND activo = 1
                `,
                [
                    idRol,
                    codigoRol
                ]
            );

        if (codigos.length === 0) {

            return res.render(
                "perfil/cambiar-rol",
                {
                    usuario: req.session.usuario,
                    error: "Código de rol incorrecto",
                    success: null
                }
            );

        }

        await pool.query(
            `
            UPDATE usuarios
            SET id_rol = ?
            WHERE id_usuario = ?
            `,
            [
                idRol,
                idUsuario
            ]
        );

        req.session.usuario.id_rol =
            idRol;

        const [usuarioActualizado] =
            await pool.query(
                `
                SELECT
                    u.*,
                    r.nombre AS rol
                FROM usuarios u
                JOIN roles r
                    ON u.id_rol = r.id_rol
                WHERE u.id_usuario = ?
                `,
                [idUsuario]
            );

        res.render(
            "perfil/cambiar-rol",
            {
                usuario: usuarioActualizado[0],
                error: null,
                success: "Rol actualizado correctamente"
            }
        );

    } catch (error) {

        console.log(error);

        res.redirect("/perfil");

    }

};

export const editarPerfil = async (req, res) => {
    try {
        const {
            usuario,
            nombre,
            apellido,
            email,
            fecha_nacimiento,
            telefono,
            localidad,
            sexo
        } = req.body;

        const idUsuario = req.session.usuario.id_usuario;

        const usuarioLimpio = usuario?.trim();
        const nombreLimpio = nombre?.trim();
        const apellidoLimpio = apellido?.trim();
        const emailLimpio = email?.trim();

        const soloTexto = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const usuarioValido = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+$/;

        if (!usuarioLimpio || usuarioLimpio.length < 3) {
            return res.status(400).send(
                "El nombre de usuario debe tener al menos 3 caracteres."
            );
        }

        if (!nombreLimpio || !soloTexto.test(nombreLimpio)) {
            return res.status(400).send("Nombre inválido.");
        }

        if (!apellidoLimpio || !soloTexto.test(apellidoLimpio)) {
            return res.status(400).send("Apellido inválido.");
        }

        if (!emailLimpio || !emailRegex.test(emailLimpio)) {
            return res.status(400).send("Correo electrónico inválido.");
        }

        const [usuariosExistentes] = await pool.query(`
            SELECT id_usuario
            FROM usuarios
            WHERE usuario = ?
            AND id_usuario != ?
        `, [usuarioLimpio, idUsuario]);

        if (usuariosExistentes.length > 0) {
            return res.status(400).send(
                "Ese nombre de usuario ya está en uso. Elegí otro."
            );
        }

        const [usuariosActuales] = await pool.query(`
            SELECT sexo
            FROM usuarios
            WHERE id_usuario = ?
        `, [idUsuario]);

        if (usuariosActuales.length === 0) {
            return res.redirect("/perfil");
        }

        const sexoActual = usuariosActuales[0].sexo;

        let sexoFinal = sexoActual;

        if (!sexoActual) {
            if (sexo !== "M" && sexo !== "F") {
                return res.status(400).send(
                    "Tenés que seleccionar Masculino o Femenino."
                );
            }

            sexoFinal = sexo;
        }

        const fechaFinal = fecha_nacimiento || null;

        await pool.query(`
            UPDATE usuarios
            SET
                usuario = ?,
                nombre = ?,
                apellido = ?,
                email = ?,
                fecha_nacimiento = ?,
                telefono = ?,
                localidad = ?,
                sexo = ?
            WHERE id_usuario = ?
        `, [
            usuarioLimpio,
            nombreLimpio,
            apellidoLimpio,
            emailLimpio,
            fechaFinal,
            telefono?.trim() || null,
            localidad?.trim() || null,
            sexoFinal,
            idUsuario
        ]);

        req.session.usuario.usuario = usuarioLimpio;
        req.session.usuario.nombre = nombreLimpio;
        req.session.usuario.apellido = apellidoLimpio;
        req.session.usuario.email = emailLimpio;
        req.session.usuario.sexo = sexoFinal;
        req.session.usuario.fecha_nacimiento = fechaFinal;
        req.session.usuario.telefono = telefono?.trim() || null;
        req.session.usuario.localidad = localidad?.trim() || null;

        res.redirect("/perfil");

    } catch (error) {
        console.log(error);
        res.status(500).send("No se pudo actualizar el perfil.");
    }
};