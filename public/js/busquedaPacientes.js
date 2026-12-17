
document.addEventListener("DOMContentLoaded", () => {

    const buscador = document.getElementById("buscarPaciente");
    const tabla = document.getElementById("tablaAdmisiones");

    if (!buscador || !tabla) return;

    const filas = Array.from(tabla.querySelectorAll("tr"));

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function buscarAdmisiones() {

        const texto = normalizar(buscador.value);
        let encontrados = 0;

        filas.forEach(fila => {

            const contenido = normalizar(fila.textContent);
            const coincide = contenido.includes(texto);

            fila.style.display = coincide ? "" : "none";

            if (coincide) {
                encontrados++;
            }
        });

        const contador = document.getElementById("totalAdmisiones");

        if (contador) {
            contador.textContent =
                `${encontrados} de ${filas.length} admisiones`;
        }

        const mensaje = document.getElementById("sinAdmisiones");

        if (mensaje) {
            mensaje.style.display =
                encontrados === 0 ? "block" : "none";
        }
    }

    buscador.addEventListener("input", buscarAdmisiones);

});
