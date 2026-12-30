# Controle de Café

App de pedidos, estoque e pagamentos de café (marca: Paulo; o nome é editável dentro do app em "Minha loja").

## Android
O arquivo pronto é `controle-de-cafe.apk`. Para gerar outro: `android/gerar.sh <número da versão>` (sempre maior que o anterior; os programas necessários estão no topo do script).

`android/chave.jks` é a chave que assina o app. Guarde bem e não divulgue: sem ela, uma versão nova não instala por cima da antiga e os dados do celular se perdem na troca.

## iPhone
APK não roda no iPhone. `python3 iphone/gerar.py <pasta>` cria o site que vai para a hospedagem (GitHub Pages, por exemplo). No iPhone: abrir o link no Safari, **Compartilhar > Adicionar à Tela de Início**. Para atualizar, gere de novo e troque os arquivos na hospedagem, no mesmo endereço.

## Dados
Os dados ficam guardados no próprio aparelho. Ainda não sincronizam entre celulares.
