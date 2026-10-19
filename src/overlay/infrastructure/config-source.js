export async function loadConfig(path) {
  const configUrl = new URL(path, location.href);
  const config = await fetchJson(configUrl);
  if (config.candidates?.length !== 2) throw new Error(`${path} precisa de exatamente 2 candidatos.`);
  const candidates = await Promise.all(config.candidates.map(async (candidate) => {
    const characterUrl = new URL(candidate.character, configUrl);
    const character = await fetchJson(characterUrl);
    return {
      ...candidate,
      giftIcon: new URL(candidate.giftIcon, configUrl).href,
      character: { ...character, model: new URL(character.model, characterUrl).href },
    };
  }));
  return { ...config, candidates };
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Falha ao ler ${url.pathname} (${response.status}).`);
  return response.json();
}
