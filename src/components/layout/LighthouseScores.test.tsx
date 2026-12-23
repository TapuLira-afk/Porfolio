import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import LighthouseScores from "./LighthouseScores";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sample = {
  url: "https://example.com/",
  generatedAt: "2026-12-17T12:00:00.000Z",
  reportUrl: "https://example.com/report.html",
  scores: { performance: 0.99, accessibility: 1, bestPractices: 0.78, seo: 1 },
};

function mockFetch(response: { ok: boolean; json: () => Promise<unknown> }) {
  const fetchMock = vi.fn(async (_url: string) => response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("<LighthouseScores />", () => {
  it("renders the 4 rings with rounded scores and labels", async () => {
    mockFetch({ ok: true, json: async () => sample });
    const { container } = render(<LighthouseScores />);
    await screen.findByText("99");
    expect(screen.getAllByText("100")).toHaveLength(2);
    expect(screen.getByText("78")).toBeTruthy();
    expect(screen.getByText("rendimiento")).toBeTruthy();
    expect(screen.getByText("buenas prácticas")).toBeTruthy();
    expect(container.querySelectorAll(".lh-ring--good")).toHaveLength(3);
    expect(container.querySelectorAll(".lh-ring--warn")).toHaveLength(1);
  });

  it("requests the JSON next to the app base", async () => {
    const fetchMock = mockFetch({ ok: true, json: async () => sample });
    render(<LighthouseScores />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][0]).toContain("lighthouse-scores.json");
  });

  it("links the rings to the report when reportUrl exists", async () => {
    mockFetch({ ok: true, json: async () => sample });
    render(<LighthouseScores />);
    const links = await screen.findAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links[0].getAttribute("href")).toBe(sample.reportUrl);
  });

  it("renders rings without links when reportUrl is null", async () => {
    mockFetch({ ok: true, json: async () => ({ ...sample, reportUrl: null }) });
    render(<LighthouseScores />);
    await screen.findByText("99");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("renders nothing when the fetch fails", async () => {
    const fetchMock = mockFetch({ ok: false, json: async () => ({}) });
    const { container } = render(<LighthouseScores />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when the JSON is corrupt", async () => {
    const fetchMock = mockFetch({
      ok: true,
      json: async () => {
        throw new Error("bad json");
      },
    });
    const { container } = render(<LighthouseScores />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container.firstChild).toBeNull();
  });
});
