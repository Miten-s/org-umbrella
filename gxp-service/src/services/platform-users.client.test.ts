jest.mock("../utils/environment", () => ({
  __esModule: true,
  default: {
    INTERNAL_API_KEY: "test-key",
    BACKEND_INTERNAL_URL: "http://backend.test"
  }
}));

import { activePlatformUserIds } from "./platform-users.client";

const fetchMock = jest.fn();
const answer = (body: unknown, ok = true) => ({
  ok,
  status: ok ? 200 : 500,
  json: async () => body
});

describe("activePlatformUserIds", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("keeps only active people", async () => {
    fetchMock.mockResolvedValue(
      answer({
        users: [
          { id: "a", status: "active" },
          { id: "b", status: "disabled" }
        ]
      })
    );
    expect([...(await activePlatformUserIds(["a", "b"]))]).toEqual(["a"]);
  });

  it("asks in batches backend accepts", async () => {
    fetchMock.mockImplementation(async (_url, init) =>
      answer({
        users: JSON.parse(init.body).ids.map((id: string) => ({
          id,
          status: "active"
        }))
      })
    );
    const ids = Array.from({ length: 1201 }, (_, i) => `u${i}`);
    expect((await activePlatformUserIds(ids)).size).toBe(1201);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("says so when backend cannot answer", async () => {
    fetchMock.mockResolvedValue(answer({}, false));
    await expect(activePlatformUserIds(["a"])).rejects.toMatchObject({
      statusCode: 503
    });
  });
});
