# Local development inputs

The repository selects Go 1.26.11 and Node 24.11.1 with asdf via `.tool-versions`. Install them with `asdf install`; Node's bundled npm reports 11.19.1. Go 1.26.11 was installed with asdf and its download checksum verified. These versions have not yet been tested against application builds.

The selected MongoDB image is `mongo:8.0.38@sha256:bdc216e9d5a6ec2cfdac789b5832fdab64cd32055f59885cae918a92de63c361`. On 2026-11-17, Docker registry metadata for both `mongo:8.0` and `mongo:8.0.38` reported this multi-platform index digest, with Linux amd64 and arm64 manifests. Registry availability is not a successful database runtime test. Docker was installed, but the sandbox could not access its daemon.

The researched Go and Node major baselines need no compatibility adjustment at this stage. See [repository inventory](repositories.md) for the independent checkouts. Database setup instructions will be added with the later implementation phases. `.env.example` contains no secrets.
