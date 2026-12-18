import { useState } from "react";

// A text field that starts from a server value. When the server value
// changes, the field falls back to it instead of keeping a stale number.
export default function useDraft(serverValue) {
    const [draft, setDraft] = useState({ base: serverValue, text: serverValue });

    return [
        draft.base === serverValue ? draft.text : serverValue,
        (text) => setDraft({ base: serverValue, text }),
    ];
}
