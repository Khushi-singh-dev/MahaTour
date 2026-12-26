export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    return response.status(503).json({ error: "Photo search is not configured" });
  }

  const query = typeof request.query.query === "string" ? request.query.query.trim() : "Maharashtra travel";
  const page = Number.parseInt(request.query.page, 10);
  const params = new URLSearchParams({
    query: query.slice(0, 100),
    page: String(Number.isInteger(page) && page > 0 ? Math.min(page, 10) : 1),
    per_page: "12",
    orientation: "landscape",
  });

  const result = await fetch(`https://api.unsplash.com/search/photos?${params}`, {
    headers: { Authorization: `Client-ID ${accessKey}`, "Accept-Version": "v1" },
  });

  if (!result.ok) {
    return response.status(502).json({ error: "Unable to load photos right now" });
  }

  const data = await result.json();
  return response.status(200).json({
    results: data.results.map(({ id, alt_description, urls, user, links }) => ({
      id,
      description: alt_description || "A view of Maharashtra",
      image: urls.regular,
      photographer: user.name,
      photographerUrl: `${user.links.html}?utm_source=mahatour&utm_medium=referral`,
      photoUrl: `${links.html}?utm_source=mahatour&utm_medium=referral`,
    })),
  });
}
