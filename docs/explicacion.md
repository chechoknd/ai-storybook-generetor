# Explicacion para construir historias e imagenes

Esta aplicacion genera un libro ilustrado a partir de archivos JSON ubicados en `src/stories/`. Cada JSON define el titulo, el estilo visual, los personajes y las escenas. Despues, el comando de generacion toma cada escena, construye un prompt y guarda una imagen PNG en `generated/<titulo-de-la-historia>/scene-XX.png`.

El flujo real del codigo es:

1. `src/index.ts` recibe el comando de consola.
2. `src/utils/file-utils.ts` carga el JSON desde `src/stories/`.
3. `src/services/image-generation.ts` recorre las escenas.
4. `src/prompts/prompt-builder.ts` arma el prompt de cada escena.
5. `src/core/nvidia-client.ts` envia el prompt a la API de NVIDIA.
6. La imagen vuelve en base64 y se guarda como PNG.

## 1. Estructura basica de una historia

Cada historia debe ser un archivo `.json` dentro de `src/stories/`.

Ejemplo minimo:

```json
{
  "title": "Galletas de estrellas fugaces",
  "style": "Ilustracion de cuento infantil, acuarela digital 3D, colores pastel suaves, iluminacion calida, personajes tiernos, fondos simples pero magicos",
  "characters": [
    {
      "name": "Dino",
      "description": "Un pequeno dinosaurio joven, tierno y entusiasta",
      "appearance": "Dinosaurio pequeno y rechoncho, verde brillante, ojos grandes marrones, cola corta, escamas suaves, expresion alegre",
      "accessories": "mochila amarilla pequena",
      "colorPalette": "verde brillante, amarillo, marron"
    }
  ],
  "scenes": [
    {
      "id": 1,
      "description": "Dino mira maravillado una estrella fugaz dorada que cruza el cielo del atardecer",
      "setting": "colina de hierba al atardecer, bosque al fondo, cielo azul profundo con primeras estrellas",
      "characters": ["Dino"],
      "action": "Dino senalando el cielo con emocion"
    }
  ]
}
```

Campos principales:

- `title`: nombre de la historia. Tambien se usa para crear la carpeta de salida.
- `style`: estilo visual global. Se incluye en todos los prompts.
- `characters`: lista de personajes disponibles.
- `scenes`: lista de escenas. Cada escena genera una imagen.

## 2. Como crear un personaje

Los personajes se definen en `characters`. La interfaz esta en `src/prompts/types.ts`:

```ts
export interface Character {
  name: string;
  description: string;
  appearance: string;
  accessories?: string;
  colorPalette?: string;
}
```

### Campos del personaje

`name`

Debe ser corto, unico y facil de repetir. Es el identificador que despues se usa en `scene.characters`.

Buen ejemplo:

```json
"name": "Dino"
```

Evita cambiarlo entre escenas. Si el personaje se llama `Dino` en `characters`, en las escenas debe decir exactamente `"Dino"`, no `"dino"`, `"Dinosaurio"` ni `"Dino feliz"`.

`description`

Sirve para explicar quien es el personaje y ahora tambien se agrega al prompt final. Usalo para identidad general, edad, energia y rol narrativo. Aun asi, los rasgos que deben verse fisicamente deben estar en `appearance`.

Ejemplo:

```json
"description": "Un pequeno dinosaurio joven, tierno y muy entusiasta"
```

`appearance`

Este es el campo mas importante para la consistencia visual. El `PromptBuilder` si lo mete dentro del prompt cuando el personaje aparece en una escena.

Debe describir rasgos visibles, no personalidad abstracta.

Buen ejemplo:

```json
"appearance": "Dinosaurio pequeno y rechoncho, verde brillante, ojos grandes marrones, cola corta, escamas suaves, expresion alegre"
```

Mal ejemplo:

```json
"appearance": "Dino es valiente y amable"
```

La valentia no le dice al modelo como dibujarlo. Mejor describe forma, color, edad, tamano, ojos, ropa, textura y silueta.

`accessories`

Tambien se incluye en el prompt final. Usalo para objetos o ropa que ayudan a reconocer el personaje.

Ejemplos buenos:

```json
"accessories": "mochila amarilla pequena"
```

```json
"accessories": "flor rosa detras de la oreja"
```

Consejo: usa uno o dos accesorios maximo. Muchos accesorios hacen que el modelo olvide alguno.

`colorPalette`

Define los colores principales del personaje y ahora se agrega al prompt final como `Paleta de colores`. Sirve para reforzar consistencia entre escenas.

Ejemplo:

```json
"colorPalette": "verde brillante, amarillo, marron"
```

Aunque este campo ya se usa, conviene repetir colores criticos en `appearance` o `accessories`, porque los modelos suelen respetar mejor los colores cuando estan pegados al rasgo visual concreto.

### Plantilla recomendada de personaje

```json
{
  "name": "Lila",
  "description": "La amiga inteligente y curiosa de Dino",
  "appearance": "Triceratops pequena de color morado suave, tres cuernos redondeados, ojos grandes expresivos, mejillas rosadas, cuerpo pequeno y tierno",
  "accessories": "flor rosa detras de la oreja",
  "colorPalette": "morado suave, lavanda, rosa"
}
```

### Reglas para que el personaje salga bien

- Usa nombres cortos y exactos.
- Repite los rasgos visuales clave en `appearance`.
- Dale una silueta clara: dinosaurio pequeno, robot redondo, nina con cabello rizado, etc.
- Define 2 o 3 colores dominantes.
- Usa un accesorio reconocible.
- No cambies ropa, colores o edad entre escenas salvo que sea intencional.
- Si un personaje necesita aparecer en una escena, agregalo a `scene.characters`.

## 3. Como crear el guion

En esta app, el guion vive dentro de `scenes`. No hay un campo separado llamado `script`; cada escena representa un momento narrativo del cuento.

Una buena historia deberia tener una progresion clara:

1. Presentacion del personaje y mundo.
2. Aparicion de un deseo, problema o misterio.
3. Intento de resolverlo.
4. Complicacion.
5. Ayuda, aprendizaje o decision.
6. Resolucion visualmente clara.
7. Cierre emocional.

Ejemplo de guion para 7 escenas:

```text
Escena 1: Dino y Lila ven una estrella fugaz caer hacia el bosque.
Escena 2: Encuentran polvo brillante en un claro magico.
Escena 3: Un viento fuerte amenaza con llevarse el polvo.
Escena 4: Corren a la cocina de la Abuela para pedir ayuda.
Escena 5: Preparan masa de galletas con los ingredientes magicos.
Escena 6: Hornean galletas en forma de estrella.
Escena 7: Comen las galletas mirando el cielo nocturno.
```

Cada escena debe poder dibujarse como una ilustracion clara. Evita meter demasiados eventos en una sola escena.

Mal ejemplo:

```json
"description": "Dino encuentra polvo magico, corre a casa, habla con la Abuela, prepara galletas y despues mira las estrellas"
```

Mejor:

```json
"description": "Dino y Lila descubren un claro magico donde el suelo brilla con polvo dorado y plateado"
```

## 4. Como crear escenas

La interfaz de una escena es:

```ts
export interface Scene {
  id: number;
  description: string;
  setting?: string;
  characters?: string[];
  action?: string;
}
```

### Campos de escena

`id`

Numero de la escena. Se usa para nombrar el archivo final:

```json
"id": 1
```

Genera:

```text
scene-01.png
```

Usa numeros consecutivos: 1, 2, 3, 4...

`description`

Es la imagen principal que quieres obtener. Debe describir lo que se ve.

Buen ejemplo:

```json
"description": "Dino y Lila miran maravillados hacia el cielo desde una colina de hierba mientras una estrella fugaz dorada cruza el atardecer"
```

Incluye:

- sujeto principal
- emocion visible
- objeto importante
- composicion general
- luz o momento del dia

`setting`

Describe el lugar. Sirve para mantener continuidad visual.

Buen ejemplo:

```json
"setting": "colina de hierba al atardecer, cielo azul profundo con estrellas, bosque denso al fondo, luz suave de la tarde"
```

Si una escena ocurre en el mismo lugar que la anterior, dilo:

```json
"setting": "el mismo claro del bosque, ahora con viento fuerte y remolinos de polvo dorado"
```

`characters`

Lista de nombres de personajes que aparecen. El codigo usa esta lista para buscar los personajes definidos arriba y agregar su `description`, `appearance`, `accessories` y `colorPalette` al prompt.

Ejemplo:

```json
"characters": ["Dino", "Lila"]
```

Importante: si omites `characters`, el codigo agrega todos los personajes de la historia al prompt. Eso puede causar que aparezcan personajes que no querias en esa imagen.

`action`

Describe que estan haciendo los personajes.

Buen ejemplo:

```json
"action": "Dino senalando al cielo con emocion, Lila mirando con ojos muy abiertos"
```

Evita acciones demasiado abstractas:

```json
"action": "aprendiendo una leccion importante"
```

Mejor:

```json
"action": "Mama se arrodilla junto a Rexy y le explica con calma mientras Rexy escucha atento"
```

## 5. Como se construye el prompt realmente

El archivo clave es `src/prompts/prompt-builder.ts`.

Actualmente el prompt se arma asi:

```ts
const parts = [
  this.story.style.replace(/Ilustración/i, "Ilustracion").replace(/libro de cuentos/i, "cuento"),
  scene.description,
  scene.setting ? `Escenario: ${scene.setting}` : "",
  scene.action ? `Accion: ${scene.action}` : "",
  `Personajes: ${sceneChars}.`,
];
```

Eso significa que cada prompt contiene:

- `style`
- `scene.description`
- `scene.setting`
- `scene.action`
- personajes presentes con `description`, `appearance`, `accessories` y `colorPalette`

Tambien hay un limite configurable:

```ts
const DEFAULT_MAX_PROMPT_LENGTH = 900;
```

Si el prompt supera 900 caracteres por defecto, el codigo lo recorta. Puedes cambiarlo con `--max-prompt-length`. Por eso conviene escribir prompts claros, no enormes. Los detalles mas importantes deben ir primero.

### Consecuencia practica

La informacion de personaje ahora queda mas completa en cada escena. Si una escena incluye `characters: ["Dino"]`, el prompt recibe la descripcion, apariencia, accesorios y paleta de Dino. Esto mejora la continuidad visual, pero el prompt todavia se recorta al pasar el limite configurado, asi que los detalles mas importantes deben ir al inicio de cada campo.

## 6. Reglas para que las imagenes queden bien

### Mantener estilo global

El `style` se repite en todas las escenas. Debe ser estable y concreto.

Buen estilo:

```json
"style": "Ilustracion de cuento infantil, acuarela digital 3D, colores pastel suaves, iluminacion calida, personajes tiernos y amigables, fondos simples, composicion cinematografica suave"
```

Evita mezclar estilos incompatibles:

```json
"style": "anime, realista, comic oscuro, acuarela, pixel art, fotografia"
```

### Mantener continuidad

Para continuidad visual, repite los elementos importantes:

- mismo nombre de personaje
- mismos colores
- mismo accesorio
- mismo lugar si la escena continua
- misma hora del dia si corresponde

Ejemplo:

```json
"setting": "el mismo claro del bosque encantado, con arboles antiguos, musgo y particulas doradas flotando"
```

### Escenas simples

Una escena debe tener una accion principal. Si hay demasiadas cosas, la imagen se vuelve confusa.

Bueno:

```json
"description": "Lila mezcla una masa dorada con destellos dentro de un tazon de ceramica mientras Dino observa emocionado"
```

Demasiado cargado:

```json
"description": "Lila mezcla, Dino corre, la Abuela lee, aparecen estrellas, el horno explota con luz, una ventana muestra el bosque y todos bailan"
```

### Composicion

Puedes pedir composiciones utiles:

- `primer plano tierno`
- `plano medio`
- `vista amplia del bosque`
- `personajes al centro`
- `mesa de cocina en primer plano`
- `cielo ocupando la parte superior`

Ejemplo:

```json
"description": "Plano medio de Dino y Lila junto a una mesa de madera, mirando una bandeja de galletas en forma de estrella que brilla suavemente"
```

### Luz y atmosfera

La luz ayuda mucho a que la imagen se vea terminada.

Ejemplos:

- `luz calida de atardecer`
- `resplandor suave del horno`
- `luz de luna entrando por la ventana`
- `particulas doradas flotando`
- `ambiente acogedor`

### Evitar texto dentro de la imagen

Los modelos de imagen suelen generar mal las letras. No pidas carteles, dialogos escritos o paginas con texto legible dentro de la imagen. Si necesitas texto, agregalo despues con otra herramienta.

Evita:

```json
"description": "Un cartel que dice BIENVENIDOS A LA COCINA MAGICA"
```

Mejor:

```json
"description": "Entrada acogedora de una cocina magica con un pequeno cartel decorativo sin texto legible"
```

## 7. Comando para generar imagenes

Primero debes tener configurado `.env` con:

```text
NVIDIA_API_KEY=tu_api_key
```

Luego ejecuta:

```bash
npm run generate -- generate galletas-de-estrellas-fugaces.json
```

La app compila TypeScript y despues ejecuta `dist/index.js`.

Salida esperada:

```text
Generating illustrations for: "Galletas de estrellas fugaces"
Scenes to generate: 7

Done! Generated images:
  /ruta/proyecto/generated/galletas-de-estrellas-fugaces/scene-01.png
  /ruta/proyecto/generated/galletas-de-estrellas-fugaces/scene-02.png
```

Para ver lo generado desde la consola:

```bash
npm run generate -- list
```

Para generar solo una escena:

```bash
npm run generate -- generate galletas-de-estrellas-fugaces.json --scene 3
```

Para ver los prompts sin generar imagenes ni llamar a NVIDIA:

```bash
npm run generate -- preview-prompts galletas-de-estrellas-fugaces.json
npm run generate -- preview-prompts galletas-de-estrellas-fugaces.json --scene 3
```

Para controlar modelo, tamano, seed, pasos o longitud maxima del prompt:

```bash
npm run generate -- generate galletas-de-estrellas-fugaces.json --model sdxl --width 1024 --height 1024 --seed 12345 --steps 30 --max-prompt-length 1600
```

Cada escena genera dos archivos:

```text
scene-01.png
scene-01-prompt.txt
```

El `.txt` guarda el prompt, negative prompt, modelo, tamano, seed y limite de prompt usados. Ese archivo es importante para comparar resultados y corregir escenas problematicas.

Ademas se guarda:

```text
story-generation.json
```

Ese manifest contiene metadata estructurada de la generacion: escena, estado, ruta de imagen, ruta del prompt, modelo, tamano, seed solicitado, seed devuelto, pasos, guidance scale, limite del prompt, prompt final y negative prompt.

Antes de generar o previsualizar, el CLI valida el JSON. Si falta `title`, `style`, `characters`, `scenes`, nombres de personaje, apariencias, ids de escena, o si una escena referencia un personaje inexistente, el comando se detiene antes de llamar a la API.

## 8. Modelo, tamano y calidad

El modelo por defecto esta en `src/services/image-generation.ts`:

```ts
model = "flux.1-schnell"
```

Ese modelo es rapido. En `src/core/nvidia-client.ts`, para Flux Schnell el codigo fuerza hasta 4 pasos:

```ts
steps: Math.min(params.numInferenceSteps ?? 4, 4)
```

Tambien hay soporte para:

- `sdxl`
- `flux.2-klein-4b`
- `flux.1-dev`

El CLI ya permite elegir modelo, seed, ancho, alto, pasos, guidance scale, negative prompt y longitud maxima del prompt:

```bash
npm run generate -- generate historia.json --model flux.1-dev --width 1024 --height 1024 --seed 777 --steps 25
```

Para SDXL tambien puedes usar:

```bash
npm run generate -- generate historia.json --model sdxl --guidance-scale 6
```

Nota: el `negativePrompt` se envia como prompt negativo en SDXL. En los modelos Flux, el cliente mantiene el dato en el archivo `scene-XX-prompt.txt`, pero la API actual usada por este proyecto no lo manda como campo separado para evitar romper la solicitud.

Por defecto, las imagenes salen en:

```text
1024x1024
```

porque `src/core/nvidia-client.ts` usa:

```ts
width: params.width ?? 1024
height: params.height ?? 1024
```

## 9. Checklist antes de generar

Antes de correr el comando, revisa:

- El archivo esta en `src/stories/`.
- El JSON es valido, sin comas sobrantes.
- Todos los `scene.characters` coinciden exactamente con nombres de `characters`.
- Cada personaje tiene `appearance` visualmente fuerte.
- Los colores importantes estan en `appearance` o `accessories`, no solo en `colorPalette`.
- Cada escena tiene una sola accion principal.
- El `style` no mezcla estilos contradictorios.
- Las escenas tienen continuidad de lugar, luz y accesorios.
- No estas pidiendo texto legible dentro de la imagen.
- El prompt no es demasiado largo; por defecto el codigo recorta despues de 900 caracteres, o despues del valor que pases con `--max-prompt-length`.

## 10. Ejemplo completo recomendado

```json
{
  "title": "El farol de la luna",
  "style": "Ilustracion de cuento infantil, acuarela digital 3D, colores pastel suaves, iluminacion calida y magica, personajes tiernos, fondos simples con detalles encantadores, composicion clara",
  "characters": [
    {
      "name": "Nina",
      "description": "Una nina curiosa que cuida un pequeno farol magico",
      "appearance": "Nina pequena de piel morena clara, cabello negro rizado recogido en dos moños, ojos grandes color miel, vestido azul claro, mejillas rosadas",
      "accessories": "farol redondo dorado con luz suave",
      "colorPalette": "azul claro, dorado, miel, rosa"
    },
    {
      "name": "Tomi",
      "description": "Un pequeno robot ayudante, timido y amable",
      "appearance": "Robot pequeno y redondeado de metal blanco, una pantalla azul como rostro, brazos cortos, ruedas pequenas, antena con punta amarilla",
      "accessories": "bufanda verde corta",
      "colorPalette": "blanco, azul, verde, amarillo"
    }
  ],
  "scenes": [
    {
      "id": 1,
      "description": "Nina sostiene su farol dorado frente a una ventana mientras ve que la luna esta apagada en el cielo nocturno",
      "setting": "habitacion acogedora, ventana grande, noche azul oscura, estrellas suaves afuera, luz calida del farol",
      "characters": ["Nina"],
      "action": "Nina mirando la luna con preocupacion y curiosidad"
    },
    {
      "id": 2,
      "description": "Nina y Tomi caminan por un sendero de flores brillantes hacia una colina bajo el cielo estrellado",
      "setting": "sendero nocturno con flores luminosas, colina al fondo, cielo azul profundo, ambiente magico",
      "characters": ["Nina", "Tomi"],
      "action": "Nina guiando con el farol dorado, Tomi avanzando a su lado con su bufanda verde"
    },
    {
      "id": 3,
      "description": "En la cima de la colina, Nina levanta el farol dorado y una luz suave sube hacia la luna",
      "setting": "cima de una colina, viento suave, estrellas alrededor, luna grande en la parte superior del cielo",
      "characters": ["Nina", "Tomi"],
      "action": "Nina levantando el farol con esperanza, Tomi mirando la luz con asombro"
    },
    {
      "id": 4,
      "description": "La luna vuelve a brillar y bania la colina con luz plateada mientras Nina y Tomi son rien felices",
      "setting": "misma colina bajo una luna brillante, flores luminosas, luz plateada mezclada con brillo dorado",
      "characters": ["Nina", "Tomi"],
      "action": "Nina abrazando el farol, Tomi levantando sus pequenos brazos con alegria"
    }
  ]
}
```

## 11. Mejoras ya implementadas

Estas mejoras ya estan en el codigo:

1. `description` y `colorPalette` del personaje entran al prompt.
2. Hay `negativePrompt` por defecto.
3. El CLI expone `model`, `width`, `height`, `seed`, `steps`, `guidance-scale` y `max-prompt-length`.
4. Cada imagen guarda un `scene-XX-prompt.txt`.
5. Puedes regenerar una sola escena con `--scene`.
6. El limite del prompt queda en 900 caracteres y puede cambiarse por CLI.
7. El JSON se valida antes de llamar a NVIDIA.
8. Existe `preview-prompts` para revisar prompts sin generar imagenes.
9. Cada corrida guarda `story-generation.json` con metadata estructurada.

El bloque de personajes ya usa todos los campos principales:

```ts
const parts = [
  char.description,
  char.appearance,
  char.accessories,
  char.colorPalette ? `Paleta de colores: ${char.colorPalette}` : "",
].filter(Boolean);
```

Asi el modelo recibiria mas informacion consistente por personaje.

Mejoras futuras recomendadas:

1. Agregar retries automaticos cuando falle la API.
2. Permitir estilos por escena sin perder el estilo global.
3. Agregar un comando para comparar dos manifests y saber que cambio entre generaciones.
4. Permitir que `generate --scene` actualice una escena dentro de un manifest existente en vez de reemplazar la corrida anterior.
5. Agregar presets de calidad como `--quality fast`, `--quality balanced` y `--quality high`.
