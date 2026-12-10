import pool from "../config/db.js";

export const listarAdmisiones = async (req, res) => {

    try {

        const buscar = req.query.buscar || "";

        const [admisiones] = await pool.query(`
            SELECT
                a.id_admision,
                a.fecha_ingreso,
                a.estado,
                p.dni,
                p.nombre,
                p.apellido,
                c.codigo
            FROM admisiones a
            JOIN pacientes p
                ON a.dni_paciente = p.dni
            LEFT JOIN camas c
                ON a.id_cama = c.id_cama
            WHERE a.estado = 'activa'
            AND a.fecha_egreso IS NULL
            AND a.id_cama IS NOT NULL
            AND (
                p.nombre LIKE ?
                OR p.apellido LIKE ?
                OR p.dni LIKE ?
            )
            ORDER BY a.id_admision DESC
        `, [
            `%${buscar}%`,
            `%${buscar}%`,
            `%${buscar}%`
        ]);



        admisiones.forEach(admision => {

            admision.fecha_formateada =
                new Date(admision.fecha_ingreso)
                .toLocaleString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });

        });


        res.render("admisiones/lista", {
            admisiones,
            buscar
        });


    } catch (error) {

        console.log(error);

        res.send("Error al obtener las admisiones activas");

    }

};



export const historialAdmisiones = async (req, res) => {

    try {

        const buscar = req.query.buscar || "";

        const [admisiones] = await pool.query(`
            SELECT
                a.id_admision,
                a.fecha_ingreso,
                a.fecha_egreso,
                a.estado,
                p.dni,
                p.nombre,
                p.apellido,
                c.codigo
            FROM admisiones a
            JOIN pacientes p
                ON a.dni_paciente = p.dni
            LEFT JOIN camas c
                ON a.id_cama = c.id_cama
            WHERE
                p.nombre LIKE ?
                OR p.apellido LIKE ?
                OR p.dni LIKE ?
            ORDER BY a.fecha_ingreso DESC
        `, [
            `%${buscar}%`,
            `%${buscar}%`,
            `%${buscar}%`
        ]);



        admisiones.forEach(admision => {

            admision.fecha_ingreso_formateada =
                new Date(admision.fecha_ingreso)
                .toLocaleString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });


            admision.fecha_egreso_formateada =
                new Date(admision.fecha_egreso)
                .toLocaleString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });

        });


        res.render("admisiones/historial", {
            admisiones,
            buscar
        });


    } catch (error) {

        console.log(error);

        res.send("Error al obtener el historial de admisiones");

    }

};




export const mostrarNuevaAdmision = async (req, res) => {
    try {
        const [pacientes] = await pool.query(`
            SELECT p.dni, p.nombre, p.apellido, p.sexo
            FROM pacientes p
            WHERE p.activo = 1
            AND p.dni NOT IN (
                SELECT a.dni_paciente
                FROM admisiones a
                WHERE a.estado = 'activa'
                AND a.fecha_egreso IS NULL
            )
            ORDER BY p.apellido, p.nombre
        `);

        const [filas] = await pool.query(`
            SELECT
                a.id_ala,
                a.nombre AS nombre_ala,
                h.id_habitacion,
                h.numero AS numero_habitacion,
                h.capacidad,
                h.piso,
                h.descripcion,
                c.id_cama,
                c.codigo,
                ocupacion.sexos_ocupantes
            FROM alas a
            LEFT JOIN habitaciones h
                ON h.id_ala = a.id_ala
            LEFT JOIN camas c
                ON c.id_habitacion = h.id_habitacion
                AND c.estado = 'libre'
            LEFT JOIN (
                SELECT
                    c2.id_habitacion,
                    GROUP_CONCAT(DISTINCT p.sexo) AS sexos_ocupantes
                FROM camas c2
                INNER JOIN admisiones ad
                    ON ad.id_cama = c2.id_cama
                    AND ad.estado = 'activa'
                    AND ad.fecha_egreso IS NULL
                INNER JOIN pacientes p
                    ON p.dni = ad.dni_paciente
                GROUP BY c2.id_habitacion
            ) ocupacion
                ON ocupacion.id_habitacion = h.id_habitacion
            ORDER BY
                a.nombre,
                h.piso,
                h.numero,
                c.codigo
        `);

        const alas = [];

        filas.forEach(fila => {
            let ala = alas.find(a => a.id_ala === fila.id_ala);

            if (!ala) {
                ala = {
                    id_ala: fila.id_ala,
                    nombre: fila.nombre_ala,
                    habitaciones: []
                };

                alas.push(ala);
            }

            if (!fila.id_habitacion) return;

            let habitacion = ala.habitaciones.find(
                h => h.id_habitacion === fila.id_habitacion
            );

            if (!habitacion) {
                habitacion = {
                    id_habitacion: fila.id_habitacion,
                    numero: fila.numero_habitacion,
                    capacidad: fila.capacidad,
                    piso: fila.piso,
                    descripcion: fila.descripcion,
                    sexos_ocupantes: fila.sexos_ocupantes || "",
                    camas: []
                };

                ala.habitaciones.push(habitacion);
            }

            if (fila.id_cama) {
                habitacion.camas.push({
                    id_cama: fila.id_cama,
                    codigo: fila.codigo
                });
            }
        });

        const alasDisponibles = alas
            .map(ala => ({
                ...ala,
                habitaciones: ala.habitaciones.filter(
                    habitacion => habitacion.camas.length > 0
                )
            }))
            .filter(ala => ala.habitaciones.length > 0);

        res.render("admisiones/nueva", {
            pacientes,
            alas: alasDisponibles
        });

    } catch (error) {
        console.log("Error al cargar nueva admisión:", error);
        res.status(500).send("Error al cargar nueva admisión");
    }
};



export const guardarAdmision = async (req, res) => {

    try {

        const {
            dni_paciente,
            motivo,
            id_cama
        } = req.body;



        const [[paciente]] =
            await pool.query(`
                SELECT sexo
                FROM pacientes
                WHERE dni = ?
            `, [dni_paciente]);



        const [[cama]] =
            await pool.query(`
                SELECT
                    c.id_cama,
                    h.id_habitacion
                FROM camas c
                JOIN habitaciones h
                    ON c.id_habitacion = h.id_habitacion
                WHERE c.id_cama = ?
            `, [id_cama]);



        const [ocupantes] =
            await pool.query(`
                SELECT
                    p.sexo
                FROM camas c
                JOIN admisiones a
                    ON a.id_cama = c.id_cama
                    AND a.estado = 'activa'
                    AND a.fecha_egreso IS NULL
                JOIN pacientes p
                    ON p.dni = a.dni_paciente
                WHERE c.id_habitacion = ?
            `, [cama.id_habitacion]);



        for (const ocupante of ocupantes) {

            if (ocupante.sexo !== paciente.sexo) {

                return res.send(
                    "No se puede internar pacientes de distinto sexo en la misma habitación."
                );

            }

        }



        await pool.query(`
            INSERT INTO admisiones
            (
                dni_paciente,
                motivo,
                estado,
                id_cama
            )
            VALUES (?, ?, 'activa', ?)
        `, [
            dni_paciente,
            motivo,
            id_cama
        ]);



        await pool.query(`
            UPDATE camas
            SET estado = 'ocupada'
            WHERE id_cama = ?
        `, [id_cama]);


        res.redirect("/admisiones");


    } catch (error) {

        console.log(error);

        res.send("Error al registrar admisión");

    }

};