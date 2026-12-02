// Fetches a URL and returns its body as base64 (no `data:` prefix).
export async function urlToBase64(url: string): Promise<string> {
    // `cache: "reload"` is load-bearing, not a perf tweak. Reference images are
    // usually on screen before they're sent (a node's photo strip, a media
    // preview), and CSS `background-image` always fetches no-cors — which puts
    // an *opaque* response in the HTTP cache for that URL. A later CORS `fetch`
    // of the same URL is served that cached entry and then rejected for having
    // no Access-Control-Allow-Origin, even though R2 does send one. Forcing a
    // fresh request sidesteps the poisoned entry; `crossOrigin="anonymous"` on
    // the <img> tags wouldn't be enough, since the thumbnails are CSS
    // backgrounds and can't opt in.
    const resp = await fetch(url, { mode: "cors", cache: "reload" });
    if (!resp.ok) throw new Error(`reference image HTTP ${resp.status}`);
    const buf = await resp.arrayBuffer();
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(",")[1]);
        reader.readAsDataURL(new Blob([buf]));
    });
}
