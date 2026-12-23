use std::sync::mpsc::{self, Sender};
use std::time::Duration;

struct Response { status: u16, body: Vec<u8> }

fn logged(
    method: &str,
    path: &str,
    clock: &mut impl FnMut() -> Duration,
    log: &Sender<String>,
    handle: impl FnOnce() -> Response,
) -> Response {
    todo!("time the handler and send one line")
}

fn main() {
    let (log, lines) = mpsc::channel();
    let mut now = 0;
    let mut clock = || {
        now += 120;
        Duration::from_micros(now)
    };
    logged("GET", "/parcels/CL-4821", &mut clock, &log, || Response { status: 200, body: b"NORTH".to_vec() });
    for line in lines.try_iter() {
        println!("{line}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::Cell;

    fn run(path: &str) -> String {
        let (log, lines) = mpsc::channel();
        let time = Cell::new(1000);
        let response = logged("POST", path, &mut || Duration::from_micros(time.get()), &log, || {
            time.set(time.get() + 250);
            Response { status: 201, body: b"ok".to_vec() }
        });
        assert_eq!((response.status, response.body), (201, b"ok".to_vec()));
        let line = lines.try_recv().expect("nothing was logged");
        assert!(lines.try_recv().is_err(), "more than one line");
        line
    }

    #[test]
    fn logs_the_whole_line() {
        assert_eq!(run("/scans"), "POST /scans 201 2 250us");
    }

    #[test]
    fn keeps_a_hostile_path_on_one_line() {
        assert_eq!(run("/a\r\nGET /b"), r"POST /a\r\nGET /b 201 2 250us");
    }

    #[test]
    fn cuts_a_long_path_before_escaping() {
        let line = run(&"\n".repeat(500));
        assert_eq!(line, format!("POST {} 201 2 250us", r"\n".repeat(100)));
    }

    #[test]
    fn answers_even_when_nobody_reads_the_log() {
        let (log, lines) = mpsc::channel();
        drop(lines);
        let response = logged("GET", "/", &mut || Duration::ZERO, &log, || Response { status: 404, body: Vec::new() });
        assert_eq!((response.status, response.body.len()), (404, 0));
    }
}
