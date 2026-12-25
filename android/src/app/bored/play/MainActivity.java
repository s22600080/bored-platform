package app.bored.play;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.OutputStream;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int PICK = 1, SAVE = 2, ASK = 3;
    /** 화면 스타일이 요구하는 가장 낮은 WebView(Chrome) 버전 */
    private static final int MIN_WEBVIEW = 111;

    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private byte[] saving;
    private boolean denied;
    private OnBackInvokedCallback back;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) {
            // 안드로이드 15부터는 화면이 상태 막대 밑까지 이어진다. 가려지지 않게 안쪽으로 민다.
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        PackageInfo engine = WebView.getCurrentWebViewPackage();
        if (engine == null || major(engine.versionName) < MIN_WEBVIEW) {
            tooOld();
            return;
        }
        start();
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(target(getIntent()));
        if (saved == null) Reminder.schedule(this);
    }

    private static int major(String v) {
        try {
            return Integer.parseInt(v.split("\\.")[0]);
        } catch (RuntimeException e) {
            return Integer.MAX_VALUE; // 버전을 읽지 못하면 일단 열어 본다
        }
    }

    private void tooOld() {
        int p = (int) (24 * getResources().getDisplayMetrics().density);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(p, p, p, p);
        TextView t = new TextView(this);
        t.setText(R.string.old_webview);
        t.setTextSize(17);
        t.setPadding(0, 0, 0, p);
        Button b = new Button(this);
        b.setText(R.string.open_store);
        b.setOnClickListener(v -> view(Uri.parse("market://details?id=com.google.android.webview")));
        box.addView(t);
        box.addView(b);
        root.addView(box);
    }

    private static String target(Intent i) {
        Uri u = i == null ? null : i.getData();
        return Site.mine(u) ? u.toString() : Site.ORIGIN + "/";
    }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"}) // 앱 안에 든 우리 화면만 연다
    private void start() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        textSize(getResources().getConfiguration());
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.addJavascriptInterface(new Bridge(), "BoredApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String scheme = r.getUrl().getScheme();
                if ("blob".equals(scheme) || "data".equals(scheme)) return null;
                return Site.get(getAssets(), r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (Site.mine(r.getUrl())) return false;
                if (r.hasGesture() && ("https".equals(r.getUrl().getScheme()) || "http".equals(r.getUrl().getScheme()))) view(r.getUrl());
                return true;
            }

            @Override
            public void doUpdateVisitedHistory(WebView v, String url, boolean reload) {
                watchBack();
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // 메모리가 모자라 화면이 꺼지면 앱까지 꺼지지 않게 다시 연다. 기록은 저장되어 있다.
                root.removeView(v);
                v.destroy();
                web = null;
                start();
                web.loadUrl(Site.ORIGIN + "/");
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsAlert(WebView v, String url, String message, JsResult r) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setPositiveButton(android.R.string.ok, null).setOnDismissListener(d -> r.confirm()).show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView v, String url, String message, JsResult r) {
                boolean[] yes = {false};
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                        .setPositiveButton(android.R.string.ok, (d, w) -> yes[0] = true)
                        .setNegativeButton(android.R.string.cancel, null)
                        .setOnDismissListener(d -> { if (yes[0]) r.confirm(); else r.cancel(); }).show();
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                // 백업 파일(.json)을 다른 형식으로 표시하는 파일 앱이 있어 모두 고를 수 있게 한다
                return go(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK);
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
    }

    /* ---------------- 뒤로 가기 ---------------- */

    /** 앱 안에서 돌아갈 화면이 있을 때만 뒤로 가기를 받는다. 없으면 시스템이 홈으로 보낸다. */
    private void watchBack() {
        if (Build.VERSION.SDK_INT < 33 || web == null) return;
        boolean can = web.canGoBack();
        if (can && back == null) {
            back = () -> { if (web != null && web.canGoBack()) web.goBack(); };
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back);
        } else if (!can && back != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(back);
            back = null;
        }
    }

    @Override
    @SuppressLint("GestureBackNavigation") // 안드로이드 12 이하에서만 불린다
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /* ---------------- 생명 주기 ---------------- */

    /** 휴대폰의 글자 크기 설정을 따른다 */
    private void textSize(Configuration c) {
        if (web != null) web.getSettings().setTextZoom(Math.round(c.fontScale * 100));
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        textSize(c);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (web != null && Site.mine(i.getData())) web.loadUrl(target(i));
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            tell("focus");
        }
        Store.prefs(this).edit().putLong("opened", System.currentTimeMillis()).apply();
        Reminder.clear(this);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private void tell(String event) {
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('" + event + "'))", null);
    }

    /* ---------------- 다른 앱과 주고받기 ---------------- */

    private boolean go(Intent i, int code) {
        try {
            startActivityForResult(i, code);
            return true;
        } catch (ActivityNotFoundException e) {
            toast(R.string.no_app);
            if (code == PICK) picking = null;
            return false;
        }
    }

    private void view(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            toast(R.string.no_app);
        }
    }

    private void toast(int text) {
        Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK && picking != null) {
            picking.onReceiveValue(u == null ? null : new Uri[] {u});
            picking = null;
        } else if (code == SAVE && u != null) {
            byte[] bytes = saving;
            saving = null;
            new Thread(() -> {
                int said = R.string.save_failed;
                if (bytes != null) {
                    try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                        if (o != null) {
                            o.write(bytes);
                            said = R.string.saved;
                        }
                    } catch (java.io.IOException | RuntimeException ignored) {
                        // 아래에서 실패를 알린다
                    }
                }
                int m = said;
                runOnUiThread(() -> toast(m));
            }).start();
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] got) {
        if (code != ASK) return;
        denied = got.length == 0 || got[0] != PackageManager.PERMISSION_GRANTED;
        if (denied) Store.prefs(this).edit().putBoolean("on", false).apply();
        Reminder.schedule(this);
        tell("bored:reminder");
    }

    private boolean allowed() {
        return getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    /** 화면(웹)이 부르는 기능. src/lib/app.ts 의 Bridge 와 짝이다. */
    final class Bridge {
        /** 웹 저장소를 통째로 베껴 둔다. 바로 꺼져도 남게 다 쓸 때까지 기다린다. */
        @JavascriptInterface
        @SuppressLint("ApplySharedPref") // 화면 스레드가 아니라 다리 스레드에서 돈다
        public void keep(String json) {
            Store.prefs(MainActivity.this).edit().putString("web", json).commit();
        }

        @JavascriptInterface
        public String kept() {
            return Store.prefs(MainActivity.this).getString("web", "");
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        @JavascriptInterface
        public void saveFile(String name, String mime, String base64) {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                saving = bytes;
                String type = mime.split(";")[0];
                go(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type.isEmpty() ? "application/octet-stream" : type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }

        @JavascriptInterface
        public void sync(String json) {
            Store.prefs(MainActivity.this).edit().putString("sync", json).apply();
            runOnUiThread(() -> Widget.refresh(MainActivity.this));
        }

        @JavascriptInterface
        public String reminder() throws JSONException {
            var p = Store.prefs(MainActivity.this);
            return new JSONObject()
                    .put("on", p.getBoolean("on", false) && allowed())
                    .put("hour", p.getInt("hour", 20)).put("minute", p.getInt("minute", 0))
                    .put("blocked", !allowed() && (denied || p.getBoolean("on", false))).toString();
        }

        @JavascriptInterface
        public void setReminder(boolean on, int hour, int minute) {
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return;
            Store.prefs(MainActivity.this).edit().putBoolean("on", on).putInt("hour", hour).putInt("minute", minute).apply();
            runOnUiThread(() -> {
                denied = false;
                if (on && !allowed()) {
                    if (Build.VERSION.SDK_INT >= 33) {
                        requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, ASK);
                        return;
                    }
                    denied = true;
                }
                Reminder.schedule(MainActivity.this);
                tell("bored:reminder");
            });
        }

        @JavascriptInterface
        public boolean addWidget() {
            AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            return m != null && m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(MainActivity.this, Widget.class), null, null);
        }
    }
}
