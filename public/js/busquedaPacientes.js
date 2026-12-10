
document.addEventListener("DOMContentLoaded", () => {

    const buscadores = document.querySelectorAll(".buscarPaciente");

    buscadores.forEach(busqueda => {

        busqueda.addEventListener("input", () => {

            const texto = busqueda.value.toLowerCase().trim();

            // Busca la tabla dentro del contenedor
            const contenedor = busqueda.closest(".contenedor");
            const tabla = contenedor?.querySelector("table");

            if (!tabla) {
                console.error("No se encontró la tabla.");
                return;
            }

            const filas = tabla.querySelectorAll("tbody tr");

            filas.forEach(fila => {

                const contenido = fila.textContent.toLowerCase();

                fila.style.display = contenido.includes(texto) ? "" : "none";

            });

        });

    });

});
