/** 안드로이드 앱(android/)이 화면에 끼워 넣는 다리. 웹에서는 없다. */
interface Bridge {
  version(): string;
  share(text: string): void;
  saveFile(name: string, mime: string, base64: string): void;
  /** 위젯과 알림에 쓸 내용 */
  sync(json: string): void;
  reminder(): string;
  /** 켤 때 알림 권한을 물어본다. 결과는 bored:reminder 이벤트로 온다. */
  setReminder(on: boolean, hour: number, minute: number): void;
  addWidget(): boolean;
}

export const app = (): Bridge | null =>
  typeof window === 'undefined' ? null : ((window as unknown as { BoredApp?: Bridge }).BoredApp ?? null);

/** 플레이스토어에 올린 뒤 주소를 넣으면 웹에 "앱으로 받기"가 나타난다. */
export const PLAY_URL = process.env.NEXT_PUBLIC_PLAY_URL ?? '';
export const APP_ID = 'app.bored.play';

async function base64(url: string): Promise<{ mime: string; data: string }> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(r.error);
    r.onload = () => resolve({ mime: blob.type || 'application/octet-stream', data: String(r.result).split(',')[1] ?? '' });
    r.readAsDataURL(blob);
  });
}

/** data: 나 blob: 주소의 내용을 파일로 저장한다. 앱에서는 저장할 곳을 고르는 화면이 뜬다. */
export function saveUrl(name: string, url: string) {
  const done = () => {
    if (url.startsWith('blob:')) window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const bridge = app();
  if (bridge) {
    void base64(url).then((f) => bridge.saveFile(name, f.mime, f.data)).finally(done);
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  done();
}

/** 'shared' 공유 화면을 열었다, 'copied' 복사했다, 'failed' 둘 다 안 됐다 */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  const bridge = app();
  if (bridge) {
    bridge.share(text);
    return 'shared';
  }
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** 앱에서는 다른 앱으로 나가거나 화면을 끄면 소리를 멈추고, 돌아오면 이어 간다. */
export function quietWhenAway(ctx: AudioContext) {
  if (!app()) return;
  document.addEventListener('visibilitychange', () => {
    void (document.visibilityState === 'hidden' ? ctx.suspend() : ctx.resume()).catch(() => {});
  });
}
