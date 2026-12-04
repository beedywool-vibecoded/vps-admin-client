// The kit's ESLint config (flat, ESLint 10), shared by every app: @beedywool/kit/eslint. Pass
// `config({ ignores: [...] })` for what the app vendors. web/dist-panel is the panel build's output.
import config from '@beedywool/kit/eslint';

export default config({ ignores: ['web/dist-panel/**'] });
