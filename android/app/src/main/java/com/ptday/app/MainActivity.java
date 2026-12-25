package com.ptday.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;

import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {

    private WebView webView;

    private static final String HOME_URL =
            "https://appassets.androidplatform.net/assets/index.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();

        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);

        webView.setWebChromeClient(new WebChromeClient());

        WebViewAssetLoader assetLoader =
                new WebViewAssetLoader.Builder()
                        .addPathHandler(
                                "/assets/",
                                new WebViewAssetLoader.AssetsPathHandler(this)
                        )
                        .build();

        webView.setWebViewClient(new WebViewClient() {

            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view,
                    android.webkit.WebResourceRequest request) {

                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });

        webView.loadUrl(HOME_URL);
    }

    @Override
    public void onBackPressed() {

        if (webView == null) {
            super.onBackPressed();
            return;
        }

        String currentUrl = webView.getUrl();

        // 현재 홈 화면인지 확인
        boolean isHome = currentUrl != null &&
                currentUrl.endsWith("/index.html");

        if (!isHome) {

            // 홈이 아니면 무조건 홈으로 이동
            webView.loadUrl(HOME_URL);

        } else {

            // 홈 화면이면 앱 종료 확인
            new AlertDialog.Builder(this)
                    .setTitle("앱 종료")
                    .setMessage("PTday를 종료하시겠습니까?")
                    .setPositiveButton("종료", (dialog, which) -> {
                        finish();
                    })
                    .setNegativeButton("취소", (dialog, which) -> {
                        dialog.dismiss();
                    })
                    .show();
        }
    }
}