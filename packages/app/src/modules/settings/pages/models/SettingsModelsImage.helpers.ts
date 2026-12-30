const imageQualityAfterSaveError = <T>(started: number, generation: number, confirmed: T, latest: T) =>
  started === generation ? confirmed : latest;

export { imageQualityAfterSaveError };
