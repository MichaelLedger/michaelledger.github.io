# Safari downloads an empty `wia` file during single sign-on

**Status** — Open. A workaround restored access to two applications that use the same identity provider. The cause of the failure is still under investigation.

**Test environment** — Safari 27.2 on macOS 27.2.1. Chrome on the same Mac served as a comparison.

**Request for IT** — Check how Active Directory Federation Services (AD FS) selects the sign-in method for desktop Safari. The goal is to sign in to both services with Safari’s default settings, including after the SSO session expires.

## How to reproduce

1. In Safari, use the default user agent and start with no active single sign-on (SSO) session. Open a protected page in either application.
2. Choose the application’s SSO option.
3. Complete the corporate sign-in prompt.

**Expected** — Safari returns to the requested page with an authenticated session.

**Actual** — Safari asks for permission to download a file or starts the download automatically. Allowing it saves a zero-byte file named `wia` in Downloads. Sign-in does not complete.

## What we tried

| Test | Result |
| --- | --- |
| Cleared website cookies in Safari and retried | The same empty download occurred. |
| Retried in Safari Private Browsing | The same issue occurred after the sign-in prompt. |
| Signed in through Chrome on the same Mac | The first application opened successfully. |
| Used Safari’s iPhone user agent for the first sign-in | The first application opened. The second application then opened in a new Safari tab. |

## Workaround for Safari

1. Cancel the download prompt if it appears. The empty file is unnecessary.
2. Open the first application in a regular Safari window.
3. Choose **Develop → User Agent → Safari — iOS — iPhone**. The iOS version may vary. If the [Develop menu](https://support.apple.com/en-us/guide/safari/sfri20948/mac) is hidden, open **Safari → Settings → Advanced** and enable **Show features for web developers**.
4. Choose SSO and complete the web sign-in. Confirm that the requested page opens.
5. Open the second application in a new tab in the same window. Continue with SSO if prompted.
6. Return to the first tab and choose **Develop → User Agent → Default (Automatically Chosen)** to restore the desktop view.

Access was verified through step 5. The original tab’s reset and a fresh sign-in after session expiry remain unverified. If the issue returns, repeat the workaround or use Chrome.

## Technical evidence

| Observation | Interpretation |
| --- | --- |
| Download metadata linked the zero-byte file to the AD FS endpoint ending in `/wia`. | The filename corresponds to the authentication endpoint. Safari’s download permission controls whether the file is saved. |
| A separate unauthenticated request returned HTTP `401 Unauthorized`, `Content-Length: 0`, and two `WWW-Authenticate` challenges, `Negotiate` and `NTLM`. | An empty initial challenge is expected. This request did not capture Safari’s response after the user entered credentials. The final HTTP status and the protocol Safari selected remain unknown. |

**Version scope** — [Safari 27.2 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes) list no specific WIA fix. This report covers one Mac. A comparison with a previous release would be needed to establish a regression.

## How sign-in works on macOS

### Where the two sign-in paths diverge

AD FS can select the web form **before** Safari attempts WIA. The two branches below represent separate sign-in attempts. The browser outcomes were observed on this Mac. IT still needs to confirm the selection rule and the cause of the WIA failure in the server logs.

**Quick preview in VS Code** — Press **⇧⌘V** to view the diagram or **⌘K** then **V** to check labels, arrows and colors beside the source.

```mermaid
sequenceDiagram
    actor U as User
    participant S as Safari on macOS
    participant A as Application
    participant F as Identity provider (AD FS)

    U->>S: Open a protected page
    S->>A: Request page
    A-->>S: Redirect to corporate sign-in
    S->>F: Request sign-in with browser user agent
    F->>F: Check intranet policy and WIA browser list

    alt WIA match — desktop Safari failure
        F-->>S: Direct browser to /adfs/ls/wia
        S->>F: Request WIA endpoint
        F-->>S: HTTP 401 challenge — Negotiate and NTLM
        Note over S,F: The initial challenge was verified separately.<br/>The final response was not captured.
        S-->>U: Show native sign-in prompt
        U->>S: Submit credentials
        S->>F: Attempt integrated authentication
        Note over S,F: The selected protocol and failure point are unknown.
        S-->>U: Offer a download named wia (0 bytes)
        Note over S,A: Safari never returns to the requested page.
    else No WIA match — fallback and intranet forms enabled
        F-->>S: Return the HTTPS sign-in form
        S-->>U: Display the corporate web form
        U->>S: Complete the form
        S->>F: Submit form over HTTPS
        F->>F: Validate credentials and apply access policy
        opt Policy requires MFA
            F-->>S: Request a second factor
            S-->>U: Show verification prompt
            U->>S: Complete verification
            S->>F: Return verification response
        end
        F-->>S: Return sign-in result for the application
        S->>A: Deliver sign-in result
        A-->>S: Start application session and return page
        S-->>U: Display the protected page
    end
```

The first sign-in used Safari’s iPhone preset. The second application may have reused that session. Signing in to the second application from a fresh session still needs testing.

### Windows Integrated Authentication (WIA)

In a SAML single sign-on flow, an application redirects Safari to its identity provider. AD FS selects an authentication method. After a successful sign-in, the application validates the SAML assertion and starts its own session. A second application using the same identity provider may then open without another password prompt.

1. **Challenge.** When AD FS selects WIA, the server can respond with HTTP `401` to ask the browser to authenticate. `Negotiate` starts a protocol negotiation called SPNEGO. The server also offered NTLM, a separate challenge-response mechanism.
2. **Kerberos on a Mac.** Safari can use macOS Kerberos support. With a valid ticket-granting ticket and access to the corporate directory, macOS can request a service ticket for the federation host. Safari presents that ticket through HTTP Negotiate. AD FS must be able to validate the ticket against the correct service identity.
3. **Completion.** Once AD FS accepts authentication and any required additional factors, it can complete the return to the application. A browser password prompt alone does not establish success. See [Apple’s SSO security guide](https://support.apple.com/guide/security/single-sign-on-security-sec0c87ccc6d/web) and [Microsoft’s WIA troubleshooting guide](https://learn.microsoft.com/en-us/windows-server/identity/ad-fs/troubleshooting/ad-fs-tshoot-iwa).

### Forms-based authentication and fallback

Forms-based authentication (FBA) lets the user sign in on an HTTPS page hosted by the identity provider. This route works without a pre-existing Mac Kerberos ticket. The same application access rules and required multifactor authentication (MFA) should still apply.

**The important decision happens before the WIA exchange.** When intranet policy selects WIA, AD FS compares the browser’s user-agent string with `WIASupportedUserAgents`. [Microsoft documents the fallback conditions](https://learn.microsoft.com/en-us/windows-server/identity/ad-fs/operations/configure-intranet-forms-based-authentication-for-devices-that-do-not-support-wia).

| Browser match and policy | Expected behavior |
| --- | --- |
| The user agent matches a WIA entry. | AD FS attempts WIA. Enabling fallback alone does not guarantee a web form after a failed exchange. |
| No entry matches, `WindowsIntegratedFallbackEnabled` is true, and intranet forms authentication is enabled. | AD FS can present the web form instead of starting WIA. |
| No entry matches and either prerequisite is missing. | The documented forms fallback cannot be relied on. Check the effective policy. |

**Why changing the user agent helped.** The iPhone preset may have avoided a desktop WIA match. The successful web sign-in supports this explanation, but the actual matching rule still needs confirmation from AD FS. Clearing cookies removes website session data while leaving the browser identity, server policy and macOS Kerberos configuration unchanged.

## IT investigation and permanent resolution

### 1. Confirm the selected authentication method

Review AD FS and federation proxy logs for the affected sign-in attempts. Compare a fresh desktop Safari attempt with the working iPhone preset. Record the network classification (intranet or extranet), matched browser rule, authentication provider, result and correlation ID where available. Keep cookies, authorization headers, credentials and SAML assertions out of the ticket.

An AD FS administrator can inspect the current settings with these read-only PowerShell commands. See Microsoft’s [global authentication policy reference](https://learn.microsoft.com/en-us/powershell/module/adfs/get-adfsglobalauthenticationpolicy?view=windowsserver2025-ps).

```powershell
Get-AdfsProperties | Select-Object -ExpandProperty WIASupportedUserAgents
Get-AdfsGlobalAuthenticationPolicy |
    Format-List PrimaryIntranetAuthenticationProvider, PrimaryExtranetAuthenticationProvider, WindowsIntegratedFallbackEnabled
```

### 2. Choose the approach that fits the Mac deployment

**For Macs without managed Kerberos, evaluate forms fallback first.** If logs confirm desktop Safari is being sent to WIA, check for broad matches such as `Macintosh` that also cover Chrome. Pilot a narrower rule for WIA-capable clients and verify both fallback prerequisites. Preserve the existing policy for rollback and test other browsers before a wider change. Browser identification should guide compatibility only. Keep MFA and access controls in force.

**For managed Macs that require seamless WIA, validate Kerberos.** Apple’s [built-in Kerberos SSO extension](https://support.apple.com/guide/deployment/kerberos-sso-extension-depe6a1cda64/web) can acquire and renew tickets. Its documented deployment requires device management, an Extensible SSO profile and connectivity to the on-premises Active Directory domain, directly or over an approved VPN. The Mac can use a local account without joining the domain.

IT should confirm the Kerberos realm, corporate DNS, clock synchronization, domain connectivity and profile coverage for the federation host. Verify that the service principal name (SPN) requested for the federation host maps uniquely to the correct AD FS service account. Test ticket renewal after reconnecting to the corporate network.

## Verification after a fix

- [ ] With Safari’s default user agent and no active SSO session, sign in to the first application and reach the protected page without a download.
- [ ] In a separate fresh session, start from the second application and reach the protected page without a download.
- [ ] Confirm the intended authentication method in AD FS logs and verify that required MFA still applies.
- [ ] Repeat after the SSO session expires without changing Safari settings or clearing cookies.
- [ ] Confirm Chrome on macOS and existing Windows WIA clients still work. Repeat on the corporate network and approved VPN where applicable.