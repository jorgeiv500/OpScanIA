# OpScanIA

Aplicación responsive construida con Next.js 16 (App Router) y Tailwind para digitalizar documentos: captura o subida de imágenes, ejecución de OCR con `deepseek-ai/DeepSeek-OCR`, clasificación + resumen vía OpenAI y chat contextual en streaming.

## Características principales
- **Uploader móvil** con `<input accept="image/*" capture="environment">`, previsualización y compresión ligera < 5 MB.
- **OCR avanzado**: tareas *Free OCR* o *Convert to Markdown* y tamaños `Tiny | Small | Base | Large | Gundam (recomendado)` con presets de `base_size`, `image_size` y `crop_mode`.
- **Resultados enriquecidos**: imagen anotada, markdown renderizado y texto plano con acciones de copiado.
- **Clasificación + resumen** validados con Zod (categoría, idioma, tema, urgencia, rationale, resumen).
- **Chat contextual** que incluye el texto OCR y las últimas interacciones; streaming SSE desde OpenAI Responses API.
- **UX profesional**: layout mobile-first, estados de carga, badges, toasts, botón de reinicio y componentes accesibles.
- **Rate limiting por IP** y helpers server-only para proteger las llaves.

## Stack
- Next.js App Router + React 19 + TypeScript
- Tailwind CSS v4
- Hugging Face Inference API (`deepseek-ai/DeepSeek-OCR`)
- OpenAI Responses API (structured outputs + streaming)
- Zod para validación y Vitest para pruebas ligeras

## Configuración
1. Instala dependencias:
   ```bash
   npm install
   ```
2. Copia `.env.example` a `.env.local` y completa cada variable:
   ```env
   HUGGINGFACE_API_TOKEN=hf_xxx
   HF_ROUTER_BASE_URL=https://router.huggingface.co/v1
   HF_DEEPSEEK_MODEL=deepseek-ai/DeepSeek-OCR:novita
   OPENAI_API_KEY=sk-xxx
   NEXT_PUBLIC_API_BASE_URL=http://localhost:3000 # opcional, útil detrás de proxys
   OPENAI_CLASSIFIER_MODEL=gpt-4.1-mini        # opcional
   OPENAI_CHAT_MODEL=gpt-4.1-mini              # opcional
   ```
   > Las llaves solo se usan en rutas server (`app/api/**`). Nunca se exponen al cliente.

3. Ejecuta la app:
   ```bash
   npm run dev
   ```
   La UI vive en `http://localhost:3000`.

4. Pruebas unitarias (prompts y esquemas):
   ```bash
   npm run test
   ```

## Flujo de la aplicación
1. **Carga/Captura** en `ImageUploader`: valida formato, comprime con `createImageBitmap` + `<canvas>` y limita a 5 MB.
2. **`POST /api/ocr`**: recibe `FormData (file, taskType, modelSize)`, aplica presets y llama a Hugging Face. Devuelve `{ text, markdown?, annotatedImage? }`.
3. **`POST /api/classify`**: usa OpenAI Responses con `response_format` (JSON Schema) + validación Zod -> `{ category, language, topic, urgency, rationale, summary }`.
4. **`POST /api/chat`**: arma system prompt con el OCR + historial (máx. 15 mensajes), abre streaming SSE directo desde OpenAI y lo reenvía al cliente.
5. El frontend muestra tabs de resultados, badge de clasificación y el chat con autoscroll + botón «Reiniciar».

## Consideraciones de producción
- **Rate limiting** in-memory (ajustable) aplicado a cada endpoint a partir del IP (`x-forwarded-for`).
- **Errores controlados**: nunca se devuelven stack traces al cliente, solo mensajes amigables.
- **Accesibilidad**: estados `aria-live`, mensajes descriptivos y componentes focusables.
- **Copiar al portapapeles**: botones para markdown/texto.
- **Streaming resiliente**: el cliente parsea eventos SSE (`response.output_text.delta`, `output_text.done`).
- **Tests**: validan que el prompt incluya todas las categorías y que el esquema rechaza categorías inválidas.

## Scripts
| Comando        | Descripción                         |
| -------------- | ----------------------------------- |
| `npm run dev`  | Desarrollo con HMR                  |
| `npm run build`| Compila la app para producción      |
| `npm run start`| Sirve la build (`.next/standalone`) |
| `npm run lint` | Linter Next/ESLint                  |
| `npm run test` | Ejecuta Vitest                      |

## Próximos pasos sugeridos
- Persistir sesiones de chat y tokens usando KV/DB en lugar de memoria.
- Añadir autenticación y cuotas por usuario.
- Conectar almacenamiento (S3/GCS) para historiales de imágenes y anotaciones.
