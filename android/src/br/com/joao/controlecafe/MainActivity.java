package br.com.joao.controlecafe;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;

/** Casca do app: mostra a pasta www e cuida de foto, planilha, links externos e botão voltar. */
public class MainActivity extends Activity {
  private static final String HOST = "localhost";
  private static final int FOTO = 1;
  private static final int PLANILHA = 2;

  private WebView tela;
  private ValueCallback<Uri[]> fotoPedida;
  private String planilha;

  @Override
  protected void onCreate(Bundle estado) {
    super.onCreate(estado);
    tela = new WebView(this);
    tela.setBackgroundColor(0xFFF4ECDD);
    setContentView(tela);

    WebSettings c = tela.getSettings();
    c.setJavaScriptEnabled(true);
    c.setDomStorageEnabled(true);
    c.setAllowFileAccess(false);
    c.setTextZoom(100);

    tela.addJavascriptInterface(new Aparelho(), "Aparelho");
    tela.setWebViewClient(new Navegacao());
    tela.setWebChromeClient(new Janela());
    // endereço https fixo: é a ele que os dados salvos ficam presos entre versões
    tela.loadUrl("https://" + HOST + "/index.html");
  }

  @Override
  public void onBackPressed() {
    tela.evaluateJavascript("voltar()", new ValueCallback<String>() {
      @Override
      public void onReceiveValue(String tratou) {
        if (!"true".equals(tratou)) moveTaskToBack(true);
      }
    });
  }

  @Override
  protected void onActivityResult(int pedido, int resultado, Intent dados) {
    super.onActivityResult(pedido, resultado, dados);
    if (pedido == FOTO && fotoPedida != null) {
      fotoPedida.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, dados));
      fotoPedida = null;
    }
    if (pedido == PLANILHA && planilha != null) {
      if (resultado == RESULT_OK && dados != null && dados.getData() != null) gravar(dados.getData());
      planilha = null;
    }
  }

  private void gravar(Uri destino) {
    try {
      OutputStream saida = getContentResolver().openOutputStream(destino);
      try {
        saida.write(planilha.getBytes("UTF-8"));
      } finally {
        saida.close();
      }
      avisar("Planilha salva");
    } catch (IOException e) {
      avisar("A planilha não foi salva");
    }
  }

  private void avisar(String texto) {
    Toast.makeText(this, texto, Toast.LENGTH_SHORT).show();
  }

  private void abrir(Intent i, int pedido) {
    try {
      startActivityForResult(i, pedido);
    } catch (ActivityNotFoundException e) {
      onActivityResult(pedido, RESULT_CANCELED, null);
      avisar("Nenhum aplicativo consegue abrir isso");
    }
  }

  private class Aparelho {
    @JavascriptInterface
    public void salvar(final String nome, final String conteudo) {
      runOnUiThread(new Runnable() {
        @Override
        public void run() {
          planilha = conteudo;
          abrir(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
              .setType("text/csv").putExtra(Intent.EXTRA_TITLE, nome), PLANILHA);
        }
      });
    }
  }

  private class Navegacao extends WebViewClient {
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      if (!HOST.equals(r.getUrl().getHost())) return null;
      String arquivo = r.getUrl().getPath().substring(1);
      try {
        boolean pagina = arquivo.endsWith(".html");
        return new WebResourceResponse(pagina ? "text/html" : "font/woff2", pagina ? "utf-8" : null, getAssets().open("www/" + arquivo));
      } catch (IOException e) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new java.io.ByteArrayInputStream(new byte[0]));
      }
    }

    @Override
    @SuppressWarnings("deprecation")
    public boolean shouldOverrideUrlLoading(WebView v, String url) {
      Uri u = Uri.parse(url);
      if (HOST.equals(u.getHost())) return false;
      try {
        startActivity(new Intent(Intent.ACTION_VIEW, u));
      } catch (ActivityNotFoundException e) {
        avisar("Nenhum aplicativo consegue abrir isso");
      }
      return true;
    }
  }

  private class Janela extends WebChromeClient {
    @Override
    public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> resposta, FileChooserParams p) {
      if (fotoPedida != null) fotoPedida.onReceiveValue(null);
      fotoPedida = resposta;
      abrir(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), FOTO);
      return true;
    }
  }
}
