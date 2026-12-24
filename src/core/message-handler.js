import { TranslationError } from '../translation/translation-provider.js';

export function createMessageHandler({ manager, runtimeId }) {
  const answer = (promise, reply) => {
    promise.then(
      (text) => reply({ ok: true, text }),
      (error) => reply({ ok: false, error: error instanceof TranslationError ? error.message : 'Translation failed.' })
    );
    return true; // keep the channel open for the asynchronous reply
  };
  return (message, sender, reply) => {
    if (sender.id !== runtimeId) return false;
    if (message?.type === 'yhc:translate' && typeof message.text === 'string') {
      return answer(manager.translate(message.text), reply);
    }
    if (message?.type === 'yhc:test' && sender.url?.startsWith(`chrome-extension://${runtimeId}/`)) {
      return answer(manager.test(), reply);
    }
    return false;
  };
}
