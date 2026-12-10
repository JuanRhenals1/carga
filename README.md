# Carga

Registro personal de gimnasio y alimentación. React + TypeScript, instalable en el celular y con uso sin conexión.
Los datos viven en el navegador (IndexedDB); no hay servidor.

## Usarla en el celular

La carpeta `docs` es la app ya compilada. En GitHub: Settings → Pages → Deploy from a branch,
rama `main`, carpeta `/docs`. Abre la dirección en el celular y elige «Instalar app» o
«Agregar a pantalla de inicio».

No cambies de dirección después: los datos quedan atados al dominio. Si tienes que hacerlo,
descarga una copia en Datos y restáurala en la dirección nueva.

## Desarrollo

    npm install
    npm run dev
    npm test
    npm run build

`npm run build` actualiza `docs`. Haz commit de esa carpeta para publicar el cambio.

Para ver la app con datos, restaura `datos-de-ejemplo.json` desde Datos. Reemplaza lo que haya.

## Dónde está cada cosa

- `src/catalogo.ts`: ejercicios, rutinas iniciales y umbrales de nivel
- `src/calculos.ts`: máximo estimado, niveles, récords, sugerencia de peso, discos
- `src/alimentos.ts`: alimentos (valores aproximados por 100 g) y comidas frecuentes iniciales
- `src/nutricion.ts`: meta diaria (Mifflin-St Jeor) y ajuste según el peso
- `src/db.ts`: tablas y copias de seguridad
- `src/pantallas/`: una pantalla por archivo

## Niveles

Máximo estimado = peso × (1 + reps / 30), con tope de 12 repeticiones. Se divide por el peso corporal
y se compara con los umbrales del ejercicio. Cuenta la mejor marca de los últimos 90 días.
Los umbrales son aproximaciones para un hombre adulto, no una tabla oficial.

## Licencias

Fira Sans se incluye con licencia SIL OFL (`src/fuentes/OFL.txt`).
