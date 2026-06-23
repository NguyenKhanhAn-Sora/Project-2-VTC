// Re-export the Context from the Context folder to maintain compatibility with existing imports
import Context from './Context/index.js';

export default Context;

// Re-export the Provider for completeness
export { Provider } from './Context/index.js';

// Also export Context as a named export for components that import it that way
export { default as Context } from './Context/index.js';
