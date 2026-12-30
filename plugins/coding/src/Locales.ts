import { createTranslator } from "@snappy/sdk/locales";

const en = {
  addProject: `Add project`,
  addProjectFailed: `Could not add the project`,
  chooseProject: `Choose a project`,
  connect: `Connect`,
  connecting: `Connecting…`,
  done: `Done`,
  enterName: `Enter a project name.`,
  enterPath: `Enter the folder path.`,
  folderExample: `C:\\path\\to\\project`,
  folderPath: `Folder path`,
  hideProjectForm: `Hide the project form`,
  lastRequest: `Latest request`,
  name: `Name`,
  project: `Project`,
  projectName: `Project name`,
  summary: `Summary`,
};

const ru = {
  addProject: `Добавить проект`,
  addProjectFailed: `Не удалось добавить проект`,
  chooseProject: `Выберите проект`,
  connect: `Подключить`,
  connecting: `Добавляю…`,
  done: `Готово`,
  enterName: `Введите название проекта.`,
  enterPath: `Укажите путь к папке.`,
  folderExample: `C:\\путь\\к\\проекту`,
  folderPath: `Путь к папке`,
  hideProjectForm: `Скрыть форму проекта`,
  lastRequest: `Последний запрос`,
  name: `Название`,
  project: `Проект`,
  projectName: `Название проекта`,
  summary: `Итог работы`,
};

export const tUi = createTranslator({ en, ru });
