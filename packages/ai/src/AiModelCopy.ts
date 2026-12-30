// cspell:disable
import type { AiModelItem, AiModelText } from "./Types";

type AiModelCopy = Pick<AiModelItem, `description` | `purposeDescription` | `title`>;

const text = (en: string, ru: string): AiModelText => ({ en, ru });

export const AiModelCopy: Record<string, AiModelCopy> = {
  "claude-fable-5.2": {
    description: text(
      `Writes and discusses text, reads images, and can search the web.`,
      `Пишет и разбирает текст, читает изображения и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(
        `Answers questions about attached images and related text.`,
        `Отвечает по прикреплённым изображениям и связанному тексту.`,
      ),
      webSearch: text(
        `Looks up current information on the web and replies in text.`,
        `Ищет актуальные сведения в интернете и отвечает текстом.`,
      ),
    },
    title: text(`Claude Fable 5.2`, `Claude Fable 5.2`),
  },
  "claude-haiku-5.5": {
    description: text(
      `Handles text and images in chat and can search the web.`,
      `Работает с текстом и изображениями в чате и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and answers in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
      webSearch: text(
        `Searches the web and answers with the found information.`,
        `Ищет в интернете и отвечает с опорой на найденное.`,
      ),
    },
    title: text(`Claude Haiku 5.5`, `Claude Haiku 5.5`),
  },
  "claude-opus-5.6": {
    description: text(
      `Works with text and images and can use web search for the reply.`,
      `Работает с текстом и изображениями и может опереться на веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(
        `Inspects images and explains what is visible.`,
        `Разбирает изображения и поясняет, что на них видно.`,
      ),
      webSearch: text(
        `Uses web search when the answer needs current sources.`,
        `Подключает веб-поиск, когда ответу нужны актуальные источники.`,
      ),
    },
    title: text(`Claude Opus 5.6`, `Claude Opus 5.6`),
  },
  "claude-sonnet-5.6": {
    description: text(
      `Replies from text and images and supports web search.`,
      `Отвечает по тексту и изображениям и поддерживает веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(`Reads images together with the question text.`, `Читает изображения вместе с текстом вопроса.`),
      webSearch: text(
        `Finds web sources and writes a text answer.`,
        `Находит источники в интернете и пишет текстовый ответ.`,
      ),
    },
    title: text(`Claude Sonnet 5.6`, `Claude Sonnet 5.6`),
  },
  "deepseek-v4-pro-0813": {
    description: text(
      `Works with text only: reading, writing, and code.`,
      `Работает только с текстом: чтение, письмо и код.`,
    ),
    title: text(`DeepSeek V4 Pro`, `DeepSeek V4 Pro`),
  },
  "deepseek-v4.1-flash-1214": {
    description: text(
      `Answers from text and images. Web search is not available.`,
      `Отвечает по тексту и изображениям. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and replies in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
    },
    title: text(`DeepSeek V4.1 Flash`, `DeepSeek V4.1 Flash`),
  },
  "flux-3-1-image": {
    description: text(
      `Creates an image from a text prompt and can use a source picture.`,
      `Создаёт изображение по текстовому запросу и может опереться на исходную картинку.`,
    ),
    title: text(`Flux 3.1 Image`, `Flux 3.1 Image`),
  },
  "flux-3-image": {
    description: text(
      `Generates an image from text and accepts a reference picture.`,
      `Генерирует изображение по тексту и принимает исходную картинку.`,
    ),
    title: text(`Flux 3 Image`, `Flux 3 Image`),
  },
  "flux-3-image-klein": {
    description: text(
      `Makes an image from a prompt and can start from a given picture.`,
      `Делает изображение по запросу и может начать с заданной картинки.`,
    ),
    title: text(`Flux 3 Image Klein`, `Flux 3 Image Klein`),
  },
  "gemini-3.1-flash-image": {
    description: text(
      `Creates an image from text or a source picture and can add a text note.`,
      `Создаёт изображение по тексту или исходной картинке и может добавить текстовое пояснение.`,
    ),
    title: text(`Gemini 3.1 Flash Image`, `Gemini 3.1 Flash Image`),
  },
  "gemini-3.1-flash-lite-image": {
    description: text(
      `Creates an image at 1K resolution and can return a short text note.`,
      `Создаёт изображение в разрешении 1K и может вернуть короткое текстовое пояснение.`,
    ),
    title: text(`Gemini 3.1 Flash Lite Image`, `Gemini 3.1 Flash Lite Image`),
  },
  "gemini-4-carbon": {
    description: text(
      `Answers from text, images, and audio, and can search the web.`,
      `Отвечает по тексту, изображениям и аудио и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(`Reads images and replies in text.`, `Читает изображения и отвечает текстом.`),
      webSearch: text(
        `Searches the web, including when the question refers to an image.`,
        `Ищет в интернете, в том числе когда вопрос связан с изображением.`,
      ),
    },
    title: text(`Gemini 4 Carbon`, `Gemini 4 Carbon`),
  },
  "gemini-4-hydrogen": {
    description: text(
      `Works with text, images, and audio and supports web search.`,
      `Работает с текстом, изображениями и аудио и поддерживает веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(`Answers questions about an attached image.`, `Отвечает на вопросы по прикреплённому изображению.`),
      webSearch: text(
        `Looks up current web information for the reply.`,
        `Ищет актуальные сведения в интернете для ответа.`,
      ),
    },
    title: text(`Gemini 4 Hydrogen`, `Gemini 4 Hydrogen`),
  },
  "gemini-4-neon": {
    description: text(
      `Takes text, images, and audio as input and can search the web.`,
      `Принимает текст, изображения и аудио и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(`Reads the image and answers in text.`, `Читает изображение и отвечает текстом.`),
      webSearch: text(`Uses web search and writes a text answer.`, `Использует веб-поиск и пишет текстовый ответ.`),
    },
    title: text(`Gemini 4 Neon`, `Gemini 4 Neon`),
  },
  "gemini-helium": {
    description: text(
      `Replies from text, images, and audio, with web search available.`,
      `Отвечает по тексту, изображениям и аудио, веб-поиск доступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Inspects an attached image and replies in text.`,
        `Разбирает прикреплённое изображение и отвечает текстом.`,
      ),
      webSearch: text(`Searches the web for current information.`, `Ищет актуальную информацию в интернете.`),
    },
    title: text(`Gemini Helium`, `Gemini Helium`),
  },
  "gemini-nano-banana-3": {
    description: text(
      `Generates an image from text or a source picture and can add text.`,
      `Генерирует изображение по тексту или исходной картинке и может добавить текст.`,
    ),
    title: text(`Gemini Nano Banana 3`, `Gemini Nano Banana 3`),
  },
  "glm-5.3-flash": {
    description: text(
      `Answers from text and images. Web search is not available.`,
      `Отвечает по тексту и изображениям. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and answers in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
    },
    title: text(`GLM 5.3 Flash`, `GLM 5.3 Flash`),
  },
  "glm-5.4": {
    description: text(
      `Works with text and images in chat. Web search is not available.`,
      `Работает с текстом и изображениями в чате. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(`Explains an attached image in text.`, `Поясняет прикреплённое изображение текстом.`),
    },
    title: text(`GLM 5.4`, `GLM 5.4`),
  },
  "gpt-4o-mini-transcribe": {
    description: text(`Turns speech from an audio file into text.`, `Превращает речь из аудиофайла в текст.`),
    title: text(`GPT-4o Mini Transcribe`, `GPT-4o Mini Transcribe`),
  },
  "gpt-4o-transcribe": {
    description: text(
      `Transcribes an audio recording into a text transcript.`,
      `Расшифровывает аудиозапись в текстовую расшифровку.`,
    ),
    title: text(`GPT-4o Transcribe`, `GPT-4o Transcribe`),
  },
  "gpt-6-luna": {
    description: text(
      `Answers from text and images, and supports web search.`,
      `Отвечает по тексту и изображениям, поддерживает веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads attached images and answers in text.`,
        `Читает прикреплённые изображения и отвечает текстом.`,
      ),
      webSearch: text(
        `Searches the web and can also read images.`,
        `Ищет в интернете и также умеет читать изображения.`,
      ),
    },
    title: text(`GPT-6 Luna`, `GPT-6 Luna`),
  },
  "gpt-6-luna-pro": {
    description: text(
      `Works with text and images and can search the web.`,
      `Работает с текстом и изображениями и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(`Answers questions about an attached image.`, `Отвечает на вопросы по прикреплённому изображению.`),
      webSearch: text(
        `Finds current web information for the answer.`,
        `Находит актуальную информацию в интернете для ответа.`,
      ),
    },
    title: text(`GPT-6 Luna Pro`, `GPT-6 Luna Pro`),
  },
  "gpt-6.1-terra": {
    description: text(
      `Replies from text and images and supports web search.`,
      `Отвечает по тексту и изображениям и поддерживает веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads images together with the user question.`,
        `Читает изображения вместе с вопросом пользователя.`,
      ),
      webSearch: text(
        `Uses web search when the reply needs current sources.`,
        `Подключает веб-поиск, когда ответу нужны актуальные источники.`,
      ),
    },
    title: text(`GPT-6.1 Terra`, `GPT-6.1 Terra`),
  },
  "gpt-6.2-sol": {
    description: text(
      `Handles text and images in chat and can search the web.`,
      `Работает с текстом и изображениями в чате и умеет искать в интернете.`,
    ),
    purposeDescription: {
      vision: text(
        `Inspects an attached image and replies in text.`,
        `Разбирает прикреплённое изображение и отвечает текстом.`,
      ),
      webSearch: text(`Searches the web and writes a text answer.`, `Ищет в интернете и пишет текстовый ответ.`),
    },
    title: text(`GPT-6.2 Sol`, `GPT-6.2 Sol`),
  },
  "gpt-6.2-sol-pro": {
    description: text(
      `Answers from text and images, with web search available.`,
      `Отвечает по тексту и изображениям, веб-поиск доступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and explains it in text.`,
        `Читает прикреплённое изображение и поясняет его текстом.`,
      ),
      webSearch: text(`Looks up current information on the web.`, `Ищет актуальные сведения в интернете.`),
    },
    title: text(`GPT-6.2 Sol Pro`, `GPT-6.2 Sol Pro`),
  },
  "gpt-6.3-astra": {
    description: text(
      `Works with text and images and can use web search.`,
      `Работает с текстом и изображениями и может использовать веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(
        `Answers from an attached image and the question text.`,
        `Отвечает по прикреплённому изображению и тексту вопроса.`,
      ),
      webSearch: text(`Searches the web for current sources.`, `Ищет актуальные источники в интернете.`),
    },
    title: text(`GPT-6.3 Astra`, `GPT-6.3 Astra`),
  },
  "gpt-image-2.6-flare": {
    description: text(
      `Creates an image from a text prompt and can use a source picture.`,
      `Создаёт изображение по текстовому запросу и может опереться на исходную картинку.`,
    ),
    title: text(`GPT Image 2.6 Flare`, `GPT Image 2.6 Flare`),
  },
  "gpt-image-2.6-sunburst": {
    description: text(
      `Generates an image from text and accepts a reference picture.`,
      `Генерирует изображение по тексту и принимает исходную картинку.`,
    ),
    title: text(`GPT Image 2.6 Sunburst`, `GPT Image 2.6 Sunburst`),
  },
  "gpt-transcribe": {
    description: text(`Converts speech in an audio file into text.`, `Преобразует речь в аудиофайле в текст.`),
    title: text(`GPT Transcribe`, `GPT Transcribe`),
  },
  "grok-4.7": {
    description: text(
      `Replies from text and images and supports web search.`,
      `Отвечает по тексту и изображениям и поддерживает веб-поиск.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and answers in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
      webSearch: text(
        `Searches the web and replies with the found information.`,
        `Ищет в интернете и отвечает с опорой на найденное.`,
      ),
    },
    title: text(`Grok 4.7`, `Grok 4.7`),
  },
  "kimi-k3": {
    description: text(
      `Answers from text and images. Web search is not available.`,
      `Отвечает по тексту и изображениям. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and replies in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
    },
    title: text(`Kimi K3`, `Kimi K3`),
  },
  "kimi-k3.1-pro": {
    description: text(
      `Works with text and images. Web search is not available.`,
      `Работает с текстом и изображениями. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Explains what is visible on an attached image.`,
        `Поясняет, что видно на прикреплённом изображении.`,
      ),
    },
    title: text(`Kimi K3.1 Pro`, `Kimi K3.1 Pro`),
  },
  "qwen3.8-flash": {
    description: text(
      `Answers from text and images. Web search is not available.`,
      `Отвечает по тексту и изображениям. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Reads an attached image and answers in text.`,
        `Читает прикреплённое изображение и отвечает текстом.`,
      ),
    },
    title: text(`Qwen3.8 Flash`, `Qwen3.8 Flash`),
  },
  "qwen3.8-max": {
    description: text(
      `Works with text and images in chat. Web search is not available.`,
      `Работает с текстом и изображениями в чате. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(
        `Inspects an attached image and replies in text.`,
        `Разбирает прикреплённое изображение и отвечает текстом.`,
      ),
    },
    title: text(`Qwen3.8 Max`, `Qwen3.8 Max`),
  },
  "qwen4-max": {
    description: text(
      `Handles text and images. Web search is not available.`,
      `Работает с текстом и изображениями. Веб-поиск недоступен.`,
    ),
    purposeDescription: {
      vision: text(`Answers questions about an attached image.`, `Отвечает на вопросы по прикреплённому изображению.`),
    },
    title: text(`Qwen4 Max`, `Qwen4 Max`),
  },
  "qwen-audio-3.1-asr-flash": {
    description: text(
      `Recognizes speech in an audio file and returns text.`,
      `Распознаёт речь в аудиофайле и возвращает текст.`,
    ),
    title: text(`Qwen Audio 3.1 ASR Flash`, `Qwen Audio 3.1 ASR Flash`),
  },
  "seedream-5-0-flash": {
    description: text(
      `Creates an image from text or a source picture at 1K or 2K.`,
      `Создаёт изображение по тексту или исходной картинке в 1K или 2K.`,
    ),
    title: text(`Seedream 5.0 Flash`, `Seedream 5.0 Flash`),
  },
  "seedream-5-5": {
    description: text(
      `Generates an image from text or a reference picture at 1K or 2K.`,
      `Генерирует изображение по тексту или исходной картинке в 1K или 2K.`,
    ),
    title: text(`Seedream 5.5`, `Seedream 5.5`),
  },
};
