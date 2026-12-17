
function toggleAdminMenu() {
    const menu = document.getElementById("adminSubmenu");

    if (menu) {
        menu.classList.toggle("mostrar");
    }
}

document.addEventListener("click", function(event) {
    const contenedor = document.querySelector(".admin-menu");
    const menu = document.getElementById("adminSubmenu");

    if (contenedor && menu && !contenedor.contains(event.target)) {
        menu.classList.remove("mostrar");
    }
});


document.addEventListener("DOMContentLoaded", () => {
    function normalizar(texto) {
        return texto
            .toLowerCase()
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }


    function activarBuscador(configuracion) {

        const buscador = document.getElementById(configuracion.buscador);
        const tabla = document.getElementById(configuracion.tabla);
        const contador = document.getElementById(configuracion.contador);
        const mensaje = configuracion.mensaje
            ? document.getElementById(configuracion.mensaje)
            : null;

        if (!buscador || !tabla) return;

        const filas = Array.from(tabla.querySelectorAll("tr"));

        function filtrar() {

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
            if (contador) {
                contador.textContent =
                    `${encontrados} de ${filas.length} ${configuracion.nombre}`;
            }
            if (mensaje) {
                mensaje.style.display =
                    encontrados === 0 ? "block" : "none";
            }
        }

        buscador.addEventListener("input", filtrar);
    }


    activarBuscador({
        buscador: "buscarRoles",
        tabla: "tablaRoles",
        contador: "contadorRoles",
        mensaje: "sinResultados",
        nombre: "roles"
    });


    activarBuscador({
        buscador: "buscarUsuarios",
        tabla: "tablaUsuarios",
        contador: "contadorUsuarios",
        mensaje: "sinResultadosUsuarios",
        nombre: "usuarios"
    });


    activarBuscador({
        buscador: "buscarCodigos",
        tabla: "tablaCodigos",
        contador: "contadorCodigos",
        mensaje: "sinResultadosCodigos",
        nombre: "códigos"
    });


    activarBuscador({
        buscador: "buscarCoberturas",
        tabla: "tablaCoberturas",
        contador: "contadorCoberturas",
        mensaje: "sinResultadosCoberturas",
        nombre: "coberturas"
    });


    activarBuscador({
        buscador: "buscarCatalogos",
        tabla: "tablaCatalogos",
        contador: "contadorCatalogos",
        mensaje: "sinResultadosCatalogos",
        nombre: "registros"
    });


    const buscadorGenerico = document.getElementById("buscarRegistros");
    const tablaGenerica = document.querySelector(".admin-tabla");
    const contadorGenerico = document.getElementById("totalRegistros");

    if (buscadorGenerico && tablaGenerica) {

        const filas = Array.from(
            tablaGenerica.querySelectorAll("tbody tr")
        );

        function filtrarGenerico() {

            const texto = normalizar(buscadorGenerico.value);

            let encontrados = 0;

            filas.forEach(fila => {

                const contenido = normalizar(fila.textContent);
                const coincide = contenido.includes(texto);

                fila.style.display = coincide ? "" : "none";

                if (coincide) {
                    encontrados++;
                }
            });
            if (contadorGenerico) {
                contadorGenerico.textContent =
                    `${encontrados} de ${filas.length} registros encontrados`;
            }
        }

        buscadorGenerico.addEventListener("input", filtrarGenerico);
    }

});
