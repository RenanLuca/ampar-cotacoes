// Robôs que abrem um link para montar a prévia (cartão com imagem e título) ou para indexar.
// Abrir a proposta por eles não é o cliente abrindo: a visualização não é contada.
const ROBOS =
  /whatsapp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|slackbot|linkedinbot|discordbot|skypeuripreview|teams|googlebot|google-inspectiontool|bingbot|applebot|embedly|pinterest|redditbot|vkshare|iframely|bot\b|crawler|spider|preview/i;

export function ehRobo(userAgent: string | null | undefined) {
  return !userAgent || ROBOS.test(userAgent);
}
