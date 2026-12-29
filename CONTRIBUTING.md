# Contributing

Thanks for helping out! The contributor documentation lives in
[the contributor guide](https://mkdp.sammaji.com/contributing):

- [How to contribute](https://mkdp.sammaji.com/contributing): bug reports, pull requests
  and releasing
- [Development setup](https://mkdp.sammaji.com/contributing/development)
- [Testing](https://mkdp.sammaji.com/contributing/testing)
- [Architecture](https://mkdp.sammaji.com/contributing/architecture)

## Release integrity

Run the release script only from a tested commit. Release tags cannot be
reused. The build jobs produce archives with read-only repository access.
The publishing job generates SHA-256 checksums and GitHub build attestations,
uploads the archives and manifest to a draft, then publishes it. Inspect a
failed draft before retrying. A published release is immutable, so correcting
an asset requires a new version.

The installers check the archive against the release's `SHA256SUMS` before
extracting the expected executable. For v0.3.1 the digests are bundled in
the checkout. Older releases without digests require a source build.
The checksum relies on GitHub serving the correct release. To independently
verify the workflow identity on a new release, run the following from the
directory containing the downloaded archive, adjusting the filename and tag.

```sh
gh attestation verify markdown-preview-linux.tar.gz \
  --repo sammaji/markdown-preview.nvim \
  --signer-workflow sammaji/markdown-preview.nvim/.github/workflows/release.yml \
  --source-ref refs/tags/v0.3.2
```
