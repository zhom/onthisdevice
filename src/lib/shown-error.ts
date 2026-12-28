/**
 * An error whose message is written for the visitor. Code that catches errors of libraries too
 * can show this one as it is; never decide by the words of a message, as they are translated.
 */
export class ShownError extends Error {}
