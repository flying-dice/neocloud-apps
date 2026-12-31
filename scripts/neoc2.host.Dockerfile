# Only for `bun run neoc2:test:image` (neoc2-host-image.mjs): the official NeoCloud image with Bun and the host test. It is
# never published or deployed. neoc2.host.Dockerfile.dockerignore lists the only files that can get in.
# For another host, change the tag (the NeoC2 commit) and the digest (of the index, for amd64 and arm64) together.
FROM flyingdice/neocloud:neoc2-c4c1fdce48c3a4aa829972cf8133d081908e67b6@sha256:c757afa2ac62e68caed1ff7cf619f841d4050e5bae696b4d9310fc31f8b7a2fc
COPY --from=oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /work
COPY --chown=65532:65532 apps apps
COPY --chown=65532:65532 scripts scripts
ENV HOME=/tmp NEOC2_HOST_BIN=/usr/local/bin/neocloud
USER 65532:65532
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/bun", "test", "./scripts/neoc2.host.test.mjs"]
CMD []
