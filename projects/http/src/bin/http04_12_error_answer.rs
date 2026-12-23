#[derive(Debug)]
enum AppError {
    BadCode,
    UnknownParcel,
    Database(String),
}

struct Response {
    status: u16,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16, text: &str) -> Response {
        Response { status, body: text.as_bytes().to_vec() }
    }
}

// Stands in for the parcel database.
fn hub_of(code: &str) -> Result<&'static str, AppError> {
    match code {
        "CL-4821" => Ok("NORTH"),
        "CL-0000" => Err(AppError::Database("SELECT hub FROM parcels: disk full".to_string())),
        _ => Err(AppError::UnknownParcel),
    }
}

fn lookup(path: &str) -> Result<Response, AppError> {
    let code = path.strip_prefix("/parcels/").ok_or(AppError::BadCode)?;
    let hub = hub_of(code)?;
    Ok(Response::new(200, hub))
}

impl From<AppError> for Response {
    fn from(error: AppError) -> Response {
        Response::new(500, &format!("{error:?}"))
    }
}

fn handle(path: &str, log: &mut Vec<String>) -> Response {
    lookup(path).unwrap_or_else(Response::from)
}

fn main() {
    let mut log = Vec::new();
    for path in ["/parcels/CL-4821", "/parcels/CL-0000"] {
        let response = handle(path, &mut log);
        println!("{} {}", response.status, String::from_utf8_lossy(&response.body));
    }
    println!("log: {log:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ask(path: &str) -> (u16, String, Vec<String>) {
        let mut log = Vec::new();
        let response = handle(path, &mut log);
        (response.status, String::from_utf8(response.body).unwrap(), log)
    }

    #[test]
    fn answers_a_known_parcel() {
        assert_eq!(ask("/parcels/CL-4821"), (200, "NORTH".to_string(), Vec::new()));
    }

    #[test]
    fn blames_the_client_for_its_mistakes() {
        let (status, _, log) = ask("/vans/3");
        assert_eq!((status, log.len()), (400, 0));
        let (status, _, log) = ask("/parcels/CL-9999");
        assert_eq!((status, log.len()), (404, 0));
    }

    #[test]
    fn hides_the_database_message() {
        let (status, body, _) = ask("/parcels/CL-0000");
        assert_eq!(status, 500);
        assert!(!body.contains("SELECT") && !body.contains("disk"), "{body}");
    }

    #[test]
    fn logs_the_database_message() {
        let (_, _, log) = ask("/parcels/CL-0000");
        assert_eq!(log.len(), 1);
        assert!(log[0].contains("SELECT hub FROM parcels: disk full"), "{log:?}");
    }
}
