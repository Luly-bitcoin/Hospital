
const form = document.querySelector("form");

form.addEventListener("submit", (e) => {

    const nombre = document.querySelector('[name="nombre"]').value.trim();
    const apellido = document.querySelector('[name="apellido"]').value.trim();
    const dni = document.querySelector('[name="dni"]').value.trim();
    const password = document.querySelector('[name="password"]').value;
    const confirmPassword = document.querySelector('[name="confirmPassword"]').value;

    const soloTexto = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;

    if (!soloTexto.test(nombre)) {
        alert("Nombre inválido");
        e.preventDefault();
        return;
    }

    if (!soloTexto.test(apellido)) {
        alert("Apellido inválido");
        e.preventDefault();
        return;
    }

    if (!/^\d{7,8}$/.test(dni)) {
        alert("DNI inválido");
        e.preventDefault();
        return;
    }

    if (password !== confirmPassword) {
        alert("Las contraseñas no coinciden");
        e.preventDefault();
        return;
    }
});


const rol = document.querySelector("#rol");
const grupoDatosMedico = document.querySelector("#grupoDatosMedico");

function esProfesional() {
    return rol.value === "MEDICO" || rol.value === "ENFERMERIA";
}

function actualizarCamposRol() {
    grupoDatosMedico.style.display = esProfesional() ? "block" : "none";

    const especialidad = document.querySelector('[name="especialidad"]');

    if (especialidad) {
        if (rol.value === "ENFERMERIA") {
            especialidad.value = "Enfermero";
            especialidad.readOnly = true;
        } else {
            especialidad.readOnly = false;

            if (rol.value !== "MEDICO") {
                especialidad.value = "";
            }
        }
    }
}

rol.addEventListener("change", actualizarCamposRol);


const inputDni = document.querySelector('[name="dni"]');

async function buscarMedico() {

    if (!esProfesional()) return;

    const dni = inputDni.value.trim();

    if (!/^\d{7,8}$/.test(dni)) return;

    try {

        const respuesta = await fetch(`/medicos/buscar-dni/${dni}`);

        if (!respuesta.ok) {
            throw new Error("Error al consultar el DNI");
        }

        const datos = await respuesta.json();

        if (!datos.existe) {
            console.log("No existe un profesional registrado con ese DNI");
            return;
        }

        const medico = datos.medico;

        document.querySelector('[name="nombre"]').value = medico.nombre || "";
        document.querySelector('[name="apellido"]').value = medico.apellido || "";
        document.querySelector('[name="sexo"]').value = medico.sexo || "";
        document.querySelector('[name="fecha_nacimiento"]').value =
            medico.fecha_nacimiento
                ? new Date(medico.fecha_nacimiento).toISOString().split("T")[0]
                : "";

        document.querySelector('[name="telefono"]').value = medico.telefono || "";
        document.querySelector('[name="localidad"]').value = medico.localidad || "";
        document.querySelector('[name="email"]').value = medico.correo_electronico || "";
        document.querySelector('[name="matricula"]').value = medico.matricula || "";

        const especialidad = document.querySelector('[name="especialidad"]');

        if (especialidad) {
            especialidad.value = medico.especialidad || "";
        }

        console.log("Datos del profesional completados");

    } catch (error) {
        console.error("Error al buscar profesional:", error);
    }
}

inputDni.addEventListener("blur", buscarMedico);


actualizarCamposRol();