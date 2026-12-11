package com.shelflife.app;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JsResult;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.util.Calendar;

/**
 * The Android shell for ShelfLife.
 *
 * The app itself is the web bundle in assets/app. This class gives it three
 * things a browser cannot: a durable copy of the data in SharedPreferences, a
 * daily local notification, and the system file picker for backup files.
 */
public class MainActivity extends Activity {

    private static final int REQ_SAVE = 1001;
    private static final int REQ_OPEN = 1002;
    private static final int REQ_NOTIFY = 1003;
    static final String PREFS = "shelflife";
    static final String CHANNEL = "shelflife-reminders";

    private WebView web;
    private ImageView splash;
    private String pendingBackup;
    private boolean atRoot = true;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0B1512"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0B1512"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        /* A WebView shows no JS dialogs without this, and confirm() silently
         * returns false: the delete button would do nothing on the phone. */
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new android.app.AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("OK", new android.content.DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(android.content.DialogInterface d, int w) { result.confirm(); }
                        })
                        .setNegativeButton("Cancel", new android.content.DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(android.content.DialogInterface d, int w) { result.cancel(); }
                        })
                        .setOnCancelListener(new android.content.DialogInterface.OnCancelListener() {
                            @Override
                            public void onCancel(android.content.DialogInterface d) { result.cancel(); }
                        })
                        .show();
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return openExternally(request.getUrl().toString());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternally(url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        splash = new ImageView(this);
        splash.setImageResource(R.drawable.splash_logo);
        int size = (int) (getResources().getDisplayMetrics().density * 148);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(size, size);
        lp.gravity = android.view.Gravity.CENTER;
        root.addView(splash, lp);

        setContentView(root);
        web.loadUrl("file:///android_asset/app/index.html");

        askForNotificationPermission();
    }

    /** Links and sms:/mailto: hand off to the system, the app itself stays put. */
    private boolean openExternally(String url) {
        if (url == null) return false;
        if (url.startsWith("file://")) return false;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void hideSplash() {
        if (splash == null) return;
        splash.animate().alpha(0f).setDuration(260).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (splash != null) {
                    ViewGroup parent = (ViewGroup) splash.getParent();
                    if (parent != null) parent.removeView(splash);
                    splash = null;
                }
            }
        }).start();
    }

    private void askForNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFY);
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (!atRoot) {
            web.evaluateJavascript("window.ShelfLife && window.ShelfLife.back()", null);
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();

        if (requestCode == REQ_SAVE) {
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out != null && pendingBackup != null) {
                    out.write(pendingBackup.getBytes("UTF-8"));
                    out.flush();
                    toast("Backup saved");
                }
            } catch (Exception e) {
                toast("Could not write that file");
            }
            pendingBackup = null;
            return;
        }

        if (requestCode == REQ_OPEN) {
            StringBuilder sb = new StringBuilder();
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(in, "UTF-8"));
                String line;
                while ((line = reader.readLine()) != null) sb.append(line);
            } catch (Exception e) {
                toast("Could not read that file");
                return;
            }
            final String json = JSONObject.quote(sb.toString());
            web.post(new Runnable() {
                @Override
                public void run() {
                    web.evaluateJavascript("window.ShelfLife && window.ShelfLife.importData(" + json + ")", null);
                }
            });
        }
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    /* ---------- the bridge the web app talks to ---------- */

    class Bridge {

        /** A durable mirror of the shelf, so a cleared WebView store loses nothing. */
        @JavascriptInterface
        public void setData(String json) {
            SharedPreferences.Editor e = getSharedPreferences(PREFS, MODE_PRIVATE).edit();
            e.putString("data", json);
            e.apply();
        }

        @JavascriptInterface
        public String getData() {
            return getSharedPreferences(PREFS, MODE_PRIVATE).getString("data", "");
        }

        @JavascriptInterface
        public void setReminder(String payload) {
            try {
                JSONObject o = new JSONObject(payload);
                boolean enabled = o.optBoolean("enabled", true);
                int hour = o.optInt("hour", 9);
                String text = o.optString("text", "");
                SharedPreferences.Editor e = getSharedPreferences(PREFS, MODE_PRIVATE).edit();
                e.putBoolean("enabled", enabled);
                e.putInt("hour", hour);
                e.putString("text", text);
                e.apply();
                if (enabled && text.length() > 0) ReminderReceiver.schedule(MainActivity.this, hour);
                else ReminderReceiver.cancel(MainActivity.this);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void setRoot(boolean root) {
            atRoot = root;
        }

        @JavascriptInterface
        public void saveBackup(final String filename, final String content) {
            pendingBackup = content;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/json");
                    i.putExtra(Intent.EXTRA_TITLE, filename);
                    try {
                        startActivityForResult(i, REQ_SAVE);
                    } catch (Exception e) {
                        toast("No file picker on this phone");
                    }
                }
            });
        }

        @JavascriptInterface
        public void pickBackup() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    try {
                        startActivityForResult(i, REQ_OPEN);
                    } catch (Exception e) {
                        toast("No file picker on this phone");
                    }
                }
            });
        }

        @JavascriptInterface
        public void shareText(final String subject, final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_SUBJECT, subject);
                    send.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(send, "Share the slip"));
                }
            });
        }

        @JavascriptInterface
        public void toastMessage(final String msg) {
            toast(msg);
        }
    }
}
