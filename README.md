upstream ⇔ downstream の接続実装
1. 役割と接続方向
backend-upstream が gRPC クライアント、backend-downstream が gRPC サーバとなり、upstream から downstream へ単方向で接続する。


BFF ──gRPC──▶ upstream(client) ──gRPC──▶ downstream(server)
                up.proto              down.proto

2. 接続設定
接続には grpc-spring-boot-starter(net.devh.boot.grpc)を利用し、設定値で接続先を切り替えられる構成とした。

| 項目               | 設定箇所                                                          | 値                                                                           |
| ---------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 接続先アドレス          | upstream `application.yml` の `grpc.client.downstream.address` | `static://localhost:29093`（既定） / 環境変数 `GRPC_CLIENT_DOWNSTREAM_ADDRESS` で上書き |
| downstream 公開ポート | downstream `application.yml` の `grpc.server.port`             | `29093`                                                                     |
| 通信方式             | `negotiation-type`                                            | `plaintext`（PoC のため TLS なし）                                                 |
| Docker 環境の接続先    | `docker-compose.yml`                                          | `static://downstream:29093`                                                 |


3. Stub の注入
upstream 側の DownstreamGrpcClient.java で、@GrpcClient("downstream") により downstream 各バージョンの BlockingStub(user v1/v2/v3、order v1/v2)を DI している。設定名 "downstream" が上記 grpc.client.downstream と紐づく。


4. 1リクエストの処理の流れ(詰め替え)
upstream は単なる中継ではなく、**up.proto ⇔ down.proto の型変換(詰め替え)**を担う。getUser を例にすると:


① BFF から up.v1 の GetUserRequest を受信
② up.v1 → down.vN へリクエストを変換
③ down の BlockingStub で downstream を呼び出し
④ down.vN レスポンス → up.v1 へ変換して BFF へ返却
呼び出す downstream のバージョン(vN)は、設定値 downstream.user.version / downstream.order.version で切り替える(互換性検証のため)。downstream 側で発生した StatusRuntimeException はそのまま再スローし、エラーを透過させている。

 
