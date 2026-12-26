'use strict';
// The Node SDK delivers LLM Insights as protobuf bytes and ships no decoder for them.
// Field numbers come from the Insight message in the Presage docs (Data Types).
const { Reader } = require('protobufjs/minimal');

const ANALYSIS = 3;
const ERROR = 4;

/** Returns the reply text, or the error marked as such. */
function decodeInsight(bytes) {
    const reader = Reader.create(bytes);
    let text = '';
    while (reader.pos < reader.len) {
        const tag = reader.uint32();
        const field = tag >>> 3;
        if (field === ANALYSIS) text = reader.string();
        else if (field === ERROR) text = `Error: ${reader.string()}`;
        else reader.skipType(tag & 7);
    }
    return text;
}

module.exports = { decodeInsight };
