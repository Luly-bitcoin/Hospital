document.addEventListener("DOMContentLoaded", () => {

    const buscador =
        document.getElementById("buscarPacienteHistorial");

    const filas =
        document.querySelectorAll(
            "#tablaHistorial tr"
        );

    buscador.addEventListener("input", () => {

        const texto =
            buscador.value.toLowerCase().trim();

        filas.forEach(fila => {

            const contenido =
                fila.textContent.toLowerCase();

            fila.style.display =
                contenido.includes(texto)
                    ? ""
                    : "none";
        });

    });

});
