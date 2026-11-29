export type AwsAccount = {
    readonly accountId: string;
    readonly region: string;
}

export type DomainNames = {
    readonly main: string;
    readonly legacy: string;
}

export type GitHubOidcConfig = {
    readonly issuer: string;
    readonly audience: string;
    readonly thumbprints: string[];
    readonly repo: string;
    readonly subjectPrefix: string;
    readonly branch: string;
}