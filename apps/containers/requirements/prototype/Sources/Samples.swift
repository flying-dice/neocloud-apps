// The sample Docker: rich enough for every story's states (all five container states, two stacks, a long name,
// dangling images, built-in and user networks, recipes that built, failed and never ran). The web UI's
// tests/spec/fixtures.js copies it in the API's shapes.
import Foundation

enum Samples {
    static let portInUse = "Error response from daemon: driver failed programming external connectivity on endpoint object-store: Bind for 0.0.0.0:9000 failed: port is already allocated"
    static let port80InUse = "Error response from daemon: driver failed programming external connectivity on endpoint app-gateway: Bind for 0.0.0.0:80 failed: port is already allocated"
    static let unreachable = "Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?"
    static let longName = "workspace-preview-renderer-for-long-running-branch-builds"

    static let containers: [Container] = [
        Container(id: 1, name: "app-gateway", image: "caddy:2.9", state: .running, status: "Up 3 hours", stack: "web",
                  command: "caddy run --config /etc/caddy/Caddyfile",
                  ports: [Port(host: 80, container: 80), Port(host: 443, container: 443)],
                  mounts: [Mount(volume: true, source: "caddy-config", target: "/config"),
                           Mount(volume: false, source: "/srv/sites", target: "/srv", readOnly: true)],
                  networks: ["web_default"], dependsOn: ["cache"],
                  logs: gatewayLogs),
        Container(id: 2, name: "cache", image: "valkey:8.1", state: .running, status: "Up 3 hours", stack: "web",
                  command: "valkey-server --save 60 1", ports: [Port(container: 6379)], networks: ["web_default"],
                  logs: ["1:M 20 Dec 2026 06:41:02.118 * Ready to accept connections tcp"]),
        Container(id: 3, name: "index-worker", image: "atlas-indexer:1.6", state: .restarting, status: "Restarting (1) 12 seconds ago",
                  command: "atlas index --watch /data", restart: "on-failure", retries: 5,
                  logs: ["error: index lock held by another process", "exiting with code 1"]),
        Container(id: 4, name: "metrics", image: "otel-collector:0.145", state: .paused, status: "Up 2 days (Paused)",
                  command: "--config=/etc/otelcol/config.yaml", ports: [Port(host: 4317, container: 4317), Port(host: 4318, container: 4318)]),
        Container(id: 5, name: "notes-db", image: "postgres:17", state: .running, status: "Up 3 hours (healthy)", stack: "notes",
                  command: "postgres", health: "Healthy", ports: [Port(container: 5432)],
                  mounts: [Mount(volume: true, source: "notes-data", target: "/var/lib/postgresql/data")],
                  networks: ["notes_default"],
                  variables: [Variable(name: "POSTGRES_USER", value: "notes"), Variable(name: "POSTGRES_PASSWORD", value: "s3cret-pa55"),
                              Variable(name: "POSTGRES_DB", value: "notes")],
                  labels: [Variable(name: "com.docker.compose.project", value: "notes")],
                  logs: dbLogs),
        Container(id: 6, name: "notes-web", image: "neocloud/notes:2.4", state: .running, status: "Up 3 hours", stack: "notes",
                  command: "node server.js", ports: [Port(host: 8080, container: 80)], networks: ["notes_default"],
                  variables: [Variable(name: "DATABASE_URL", value: "postgres://notes@notes-db/notes")], dependsOn: ["notes-db"],
                  logs: ["listening on :80"]),
        Container(id: 7, name: "object-store", image: "minio:2026.10", state: .stopped, status: "Exited (0) 2 days ago",
                  command: "server /data --console-address :9001", ports: [Port(host: 9000, container: 9000), Port(host: 9001, container: 9001)],
                  mounts: [Mount(volume: true, source: "minio-data", target: "/data")],
                  logs: ["API: http://172.17.0.4:9000", "Console: http://172.17.0.4:9001", "Exiting on signal: terminated"]),
        Container(id: 8, name: "redis-dev", image: "redis:7.4", state: .stopped, status: "Exited (1) 5 minutes ago",
                  command: "redis-server", ports: [Port(host: 6380, container: 6379)],
                  logs: ["# Fatal error, can't open config file '/usr/local/etc/redis/redis.conf': No such file or directory"]),
        Container(id: 9, name: "web-2", image: "nginx:1.27", state: .running, status: "Up 20 minutes",
                  command: "nginx -g 'daemon off;'", ports: [Port(host: 8082, container: 80)]),
        Container(id: 10, name: "web-10", image: "nginx:1.27", state: .created, status: "Created",
                  command: "nginx -g 'daemon off;'", ports: [Port(host: 8090, container: 80)]),
        Container(id: 11, name: longName, image: "registry.node.internal/workspace/preview-renderer:2026.12.16-rc3",
                  state: .created, status: "Created", command: "render --serve", ports: []),
    ]

    static let gatewayLogs: [String] = [
        "{\"level\":\"info\",\"ts\":1766212862.1,\"msg\":\"using config from file\",\"file\":\"/etc/caddy/Caddyfile\"}",
        "{\"level\":\"info\",\"ts\":1766212862.2,\"msg\":\"serving initial configuration\"}",
        "{\"level\":\"info\",\"ts\":1766212862.4,\"logger\":\"tls\",\"msg\":\"certificate obtained successfully\",\"identifier\":\"notes.node.internal\"}",
        "{\"level\":\"info\",\"ts\":1766216411.9,\"logger\":\"http.log.access\",\"msg\":\"handled request\",\"request\":{\"method\":\"GET\",\"uri\":\"/\"},\"status\":200}",
        "{\"level\":\"info\",\"ts\":1766216415.0,\"logger\":\"http.log.access\",\"msg\":\"handled request\",\"request\":{\"method\":\"GET\",\"uri\":\"/api/notes\"},\"status\":200}",
    ]

    static let dbLogs: [String] = [
        "PostgreSQL Database directory appears to contain a database; Skipping initialization",
        "2026-12-20 06:41:03.512 UTC [1] LOG:  starting PostgreSQL 17.2 (Debian 17.2-1.pgdg120+1) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14) 12.2.0, 64-bit",
        "2026-12-20 06:41:03.513 UTC [1] LOG:  listening on IPv4 address \"0.0.0.0\", port 5432",
        "2026-12-20 06:41:03.513 UTC [1] LOG:  listening on IPv6 address \"::\", port 5432",
        "2026-12-20 06:41:03.520 UTC [1] LOG:  listening on Unix socket \"/var/run/postgresql/.s.PGSQL.5432\"",
        "2026-12-20 06:41:03.531 UTC [29] LOG:  database system was shut down at 2026-12-20 06:40:58 UTC",
        "2026-12-20 06:41:03.540 UTC [1] LOG:  database system is ready to accept connections",
        "2026-12-20 07:46:03.611 UTC [27] LOG:  checkpoint starting: time",
        "2026-12-20 07:46:07.902 UTC [27] LOG:  checkpoint complete: wrote 43 buffers (0.3%); 0 WAL file(s) added, 0 removed, 0 recycled; write=4.215 s, sync=0.021 s, total=4.292 s",
    ]

    static let images: [DockerImage] = [
        DockerImage(id: 1, reference: "atlas-indexer:1.6", digest: "sha256:5c1e…9a02", size: 212, age: "3 weeks ago", users: ["index-worker"]),
        DockerImage(id: 2, reference: "caddy:2.9", digest: "sha256:0f7d…c41b", size: 48, age: "2 months ago", users: ["app-gateway"]),
        DockerImage(id: 3, reference: "minio:2026.10", digest: "sha256:a8e2…7710", size: 175, age: "2 months ago", users: ["object-store"]),
        DockerImage(id: 4, reference: "neocloud/notes:2.4", digest: "sha256:91b0…e3f8", size: 156, age: "2 hours ago", users: ["notes-web"]),
        DockerImage(id: 5, reference: "nginx:1.27", digest: "sha256:3d4c…0b9e", size: 192, age: "1 month ago", users: ["web-2", "web-10"]),
        DockerImage(id: 6, reference: "otel-collector:0.145", digest: "sha256:77aa…5d21", size: 96, age: "1 month ago", users: ["metrics"]),
        DockerImage(id: 7, reference: "postgres:17", digest: "sha256:e1f0…2c6a", size: 438, age: "3 weeks ago", users: ["notes-db"]),
        DockerImage(id: 8, reference: "redis:7.4", digest: "sha256:6b2e…8f13", size: 117, age: "5 weeks ago", users: ["redis-dev"]),
        DockerImage(id: 9, reference: "registry.node.internal/workspace/preview-renderer:2026.12.16-rc3", digest: "sha256:c0de…11aa",
                    size: 1240, age: "4 days ago", users: [longName]),
        DockerImage(id: 10, reference: "valkey:8.1", digest: "sha256:4f9a…d0c7", size: 41, age: "6 weeks ago", users: ["cache"]),
        DockerImage(id: 11, reference: nil, digest: "sha256:8e3b…a4f0", size: 210, age: "2 hours ago", users: []),
        DockerImage(id: 12, reference: nil, digest: "sha256:2a71…93cd", size: 120, age: "3 days ago", users: []),
        DockerImage(id: 13, reference: nil, digest: "sha256:f05c…6e18", size: 80, age: "2 weeks ago", users: []),
    ]

    static let volumes: [Volume] = [
        Volume(name: "build-cache", created: "3 weeks ago"),
        Volume(name: "caddy-config", created: "2 months ago", users: ["app-gateway"]),
        Volume(name: "minio-data", created: "2 months ago", users: ["object-store"]),
        Volume(name: "notes-data", created: "3 weeks ago", users: ["notes-db"]),
        Volume(name: "9f2c6a01d3e84b7c", created: "4 days ago", anonymous: true),
    ]

    static let networks: [Network] = [
        Network(name: "bridge", subnet: "172.17.0.0/16", gateway: "172.17.0.1", builtIn: true,
                containers: ["index-worker", "metrics", "object-store", "redis-dev", "web-2"]),
        Network(name: "host", driver: "host", builtIn: true),
        Network(name: "none", driver: "null", builtIn: true),
        Network(name: "internal-backend", subnet: "10.20.0.0/16", gateway: "10.20.0.1", isInternal: true, attachable: true),
        Network(name: "notes_default", subnet: "172.20.0.0/16", gateway: "172.20.0.1", containers: ["notes-db", "notes-web"]),
        Network(name: "web_default", subnet: "172.21.0.0/16", gateway: "172.21.0.1", containers: ["app-gateway", "cache"]),
    ]

    static let recipes: [Recipe] = [
        Recipe(id: 1, name: "atlas-indexer:1.7", dockerfile: "FROM rust:1.83 AS build\nWORKDIR /src\nCOPY . .\nRUN cargo build --release\n\nFROM debian:12-slim\nCOPY --from=build /src/target/release/atlas /usr/local/bin/\nENTRYPOINT [\"atlas\"]",
               last: .failed("Yesterday", "failed to solve: process \"/bin/sh -c cargo build --release\" did not complete successfully: exit code: 101"),
               output: ["#1 [internal] load build definition from Dockerfile", "#5 [build 3/4] RUN cargo build --release",
                        "#5 41.20 error[E0432]: unresolved import `atlas::watch`", "#5 ERROR: process \"/bin/sh -c cargo build --release\" did not complete successfully: exit code: 101"]),
        Recipe(id: 2, name: "neocloud/notes:dev", dockerfile: "FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE 80\nCMD [\"node\", \"server.js\"]",
               last: .succeeded("2 hours ago"),
               output: ["#1 [internal] load build definition from Dockerfile", "#4 [2/5] WORKDIR /app", "#6 [4/5] RUN npm ci --omit=dev",
                        "#6 6.912 added 142 packages in 6s", "#8 exporting to image", "#8 naming to docker.io/neocloud/notes:dev done"]),
        Recipe(id: 3, name: "preview-renderer:local", dockerfile: "FROM registry.node.internal/workspace/preview-renderer:2026.12.16-rc3\nCOPY fonts/ /usr/share/fonts/\n"),
    ]
}
