# Security

## Reporting a problem

If you find a security problem with woburnworks.com, its snow plow reports API,
or this code, please email **info@woburnworks.com** instead of opening a public
issue. Include what you found and how to reproduce it. You'll get a reply within
a week, and credit in the fix if you'd like it.

## What's in scope

- The site at woburnworks.com (a static site on AWS Amplify).
- The snow plow reports API (`infra/plow-api.yaml`): anonymous reports, rate
  limited, no personal data stored.
- The code and setup scripts in this repo.

Sites that other towns run from forks of this repo are run by those towns'
volunteers; report problems with them to their contact address.

## Not a vulnerability

- The Mapbox token in `src/city.config.js` is a public token, restricted in
  Mapbox to this site's domains.
- The snow API's address is public by design; abuse is limited by rate limits
  and a concurrency cap.
