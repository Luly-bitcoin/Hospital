
function confirmarLogout() {
    const respuesta = confirm(
        "¿Está seguro que desea cerrar sesión?"
    );

    if (respuesta) {
        window.location.href = "/logout";
    }
}

const btnEditar = document.getElementById("btnEditar");
const form = document.getElementById("formPerfil");

let modoEdicion = false;

const soloLetras = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/;
const soloNumeros = /^[0-9]+$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

btnEditar.addEventListener("click", () => {

    const campos = document.querySelectorAll(".editable");

    if (!modoEdicion) {

        campos.forEach(campo => {
            campo.removeAttribute("readonly");

            campo.removeAttribute("disabled");
        });

        btnEditar.textContent = "Guardar Cambios";
        modoEdicion = true;

    } else {

        const usuario = document.querySelector('[name="usuario"]').value.trim();
        const nombre = document.querySelector('[name="nombre"]').value.trim();
        const apellido = document.querySelector('[name="apellido"]').value.trim();
        const email = document.querySelector('[name="email"]').value.trim();
        const fecha = document.querySelector('[name="fecha_nacimiento"]').value;
        const telefono = document.querySelector('[name="telefono"]').value.trim();
        const localidad = document.querySelector('[name="localidad"]').value.trim();

        const campoSexo = document.querySelector('[name="sexo"]');
        const sexo = campoSexo ? campoSexo.value : null;

        if (usuario.length < 3) {
            alert("El nombre de usuario debe tener al menos 3 caracteres.");
            return;
        }

        if (!nombre || !soloLetras.test(nombre)) {
            alert("El nombre solo puede contener letras y espacios.");
            return;
        }

        if (!apellido || !soloLetras.test(apellido)) {
            alert("El apellido solo puede contener letras y espacios.");
            return;
        }

        const dni = document.querySelector(
            '.grupo input:not([name])[type="text"]'
        );

        if (!emailRegex.test(email)) {
            alert("Ingresá un correo electrónico válido.");
            return;
        }

        if (fecha) {
            const fechaIngresada = new Date(fecha + "T00:00:00");
            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);

            if (isNaN(fechaIngresada.getTime()) || fechaIngresada > hoy) {
                alert("La fecha de nacimiento no puede ser posterior a hoy.");
                return;
            }
        }

        if (telefono && !soloNumeros.test(telefono)) {
            alert("El teléfono solo debe contener números.");
            return;
        }

        if (localidad && !soloLetras.test(localidad)) {
            alert("La localidad solo puede contener letras y espacios.");
            return;
        }

        if (campoSexo && sexo !== "M" && sexo !== "F") {
            alert("Seleccioná Masculino o Femenino.");
            return;
        }

        form.submit();
    }
});
