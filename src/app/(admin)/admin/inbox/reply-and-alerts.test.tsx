import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { en } from "@/i18n/dictionaries/en";

const { draftReplyAction, setAlertsAction } = vi.hoisted(() => ({
  draftReplyAction: vi.fn(),
  setAlertsAction: vi.fn(),
}));
vi.mock("./reply-actions", () => ({ draftReplyAction, setAlertsAction }));

import { AlertSwitch } from "./AlertSwitch";
import { ReadyReply } from "./ReadyReply";

const { reply, alerts } = en.admin.inbox;
const show = async (ui: React.ReactElement) =>
  act(async () => {
    render(
      <I18nProvider locale="en" dictionary={en}>
        {ui}
      </I18nProvider>,
    );
  });
const press = (name: string) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

const draft = {
  ready: true,
  customer_name: "Asha",
  phone: "+919000000001",
  message: "Hi Asha, please bring the laptop in.",
  checked: true,
};

describe("a ready reply", () => {
  it("waits to be asked, then can be changed and sent from the owner's own WhatsApp", async () => {
    draftReplyAction.mockResolvedValue(draft);
    await show(<ReadyReply record="ticket" id="t1" start={false} />);
    expect(draftReplyAction).not.toHaveBeenCalled();
    await press(reply.write);
    expect(draftReplyAction).toHaveBeenCalledWith({ record: "ticket", id: "t1" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Come by at 5" } });
    const link = screen.getByRole("link", { name: en.admin.common.whatsapp });
    expect(new URL(link.getAttribute("href")!).searchParams.get("text")).toBe("Come by at 5");
  });

  it("is written at once when the owner comes from an alert, and says so if it can't be", async () => {
    draftReplyAction.mockReset().mockResolvedValue({ ready: false });
    await show(<ReadyReply record="lead" id="l1" start />);
    expect(draftReplyAction).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).toHaveTextContent(reply.failed);
    draftReplyAction.mockResolvedValue(draft);
    await press(reply.write);
    expect(screen.getByRole("textbox")).toHaveValue(draft.message);
  });
});

describe("alerts on this device", () => {
  const device = { endpoint: "https://web.push.apple.com/abc", unsubscribe: vi.fn() };
  let subscribed: typeof device | null;
  const pushManager = {
    getSubscription: async () => subscribed,
    subscribe: vi.fn(async (_options: object) => (subscribed = device)),
  };
  const registration = { active: {}, installing: null, waiting: null, pushManager };
  const allow = (answer: string) =>
    vi.stubGlobal("Notification", { requestPermission: async () => answer });

  beforeEach(() => {
    subscribed = null;
    device.unsubscribe.mockReset();
    setAlertsAction.mockReset().mockResolvedValue(true);
    vi.stubGlobal("PushManager", class {});
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { getRegistration: async () => registration, register: async () => registration },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "serviceWorker");
  });

  it("turns on after the browser's own question, and off again", async () => {
    allow("granted");
    await show(<AlertSwitch publicKey="key" />);
    await press(alerts.turnOn);
    expect(pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: "key",
    });
    expect(setAlertsAction).toHaveBeenLastCalledWith(device.endpoint, true);
    expect(screen.getByText(alerts.on)).toBeInTheDocument();
    await press(alerts.turnOff);
    expect(setAlertsAction).toHaveBeenLastCalledWith(device.endpoint, false);
    expect(device.unsubscribe).toHaveBeenCalled();
    expect(screen.getByText(alerts.off)).toBeInTheDocument();
  });

  it("explains a browser that blocks alerts", async () => {
    allow("denied");
    await show(<AlertSwitch publicKey="key" />);
    await press(alerts.turnOn);
    expect(screen.getByRole("alert")).toHaveTextContent(alerts.blocked);
    expect(setAlertsAction).not.toHaveBeenCalled();
  });

  it("never claims to be on when the device could not be saved", async () => {
    allow("granted");
    setAlertsAction.mockResolvedValue(false);
    await show(<AlertSwitch publicKey="key" />);
    await press(alerts.turnOn);
    expect(device.unsubscribe).toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(alerts.notNow);
    expect(screen.getByRole("button", { name: alerts.turnOn })).toBeInTheDocument();
  });

  it("tells an iPhone owner to add the shop to the home screen first", async () => {
    vi.unstubAllGlobals();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone)");
    await show(<AlertSwitch publicKey="key" />);
    expect(screen.getByText(alerts.iphone)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
