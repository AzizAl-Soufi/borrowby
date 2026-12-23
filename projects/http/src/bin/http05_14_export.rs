use std::io::{self, BufWriter, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug)]
enum ExportError<E> {
    Row(E),
    Io(io::Error),
}

impl<E> From<io::Error> for ExportError<E> {
    fn from(error: io::Error) -> Self {
        ExportError::Io(error)
    }
}

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn export<E>(output: &mut impl Write, version: Version, rows: impl IntoIterator<Item = Result<Parcel, E>>) -> Result<(), ExportError<E>> {
    todo!()
}

fn main() {
    for version in [Version::Http11, Version::Http10] {
        let parcel = Parcel { code: "CL-4821".to_string(), city: "Oslo".to_string(), grams: 900 };
        let mut output = Vec::new();
        match export(&mut output, version, [Ok(parcel), Err("database gone")]) {
            Ok(()) => println!("sent"),
            Err(ExportError::Row(error)) => println!("row: {error}"),
            Err(ExportError::Io(error)) => println!("io: {error}"),
        }
        println!("{:?}", String::from_utf8_lossy(&output));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parcel(number: u32) -> Result<Parcel, String> {
        Ok(Parcel { code: format!("CL-{number}"), city: "Oslo".to_string(), grams: 900 })
    }

    fn run(version: Version, rows: Vec<Result<Parcel, String>>) -> (Result<(), ExportError<String>>, String, String) {
        let mut output = Vec::new();
        let result = export(&mut output, version, rows);
        let text = String::from_utf8(output).unwrap();
        let (head, body) = text.split_once("\r\n\r\n").expect("no end of the head");
        (result, head.to_string(), body.to_string())
    }

    // The data, the number of chunks, and whether the last chunk is there.
    fn decode(mut body: &str) -> (String, usize, bool) {
        let (mut data, mut chunks) = (String::new(), 0);
        loop {
            if body == "0\r\n\r\n" {
                return (data, chunks, true);
            }
            let Some((size, rest)) = body.split_once("\r\n") else {
                assert!(body.is_empty(), "stray bytes {body:?}");
                return (data, chunks, false);
            };
            let size = usize::from_str_radix(size, 16).expect("bad chunk size");
            assert!(size > 0, "a zero chunk in the middle");
            data.push_str(&rest[..size]);
            chunks += 1;
            body = rest[size..].strip_prefix("\r\n").expect("chunk without CR LF");
        }
    }

    #[test]
    fn sends_chunks_to_a_newer_client() {
        let (result, head, body) = run(Version::Http11, vec![parcel(1), parcel(2)]);
        assert!(result.is_ok());
        assert!(head.starts_with("HTTP/1.1 200 OK\r\n"), "{head}");
        assert!(head.contains("Content-Type: text/csv") && head.contains("Transfer-Encoding: chunked"), "{head}");
        assert!(!head.contains("Content-Length"), "{head}");
        let (data, _, ended) = decode(&body);
        assert_eq!(data, "code,city,grams\nCL-1,Oslo,900\nCL-2,Oslo,900\n");
        assert!(ended);
    }

    #[test]
    fn sends_plain_text_to_an_older_client() {
        let (result, head, body) = run(Version::Http10, vec![parcel(1)]);
        assert!(result.is_ok());
        assert!(head.contains("Connection: close") && !head.contains("Transfer-Encoding"), "{head}");
        assert_eq!(body, "code,city,grams\nCL-1,Oslo,900\n");
    }

    #[test]
    fn gathers_rows_into_large_chunks() {
        let (_, _, body) = run(Version::Http11, (0..500).map(parcel).collect());
        let (data, chunks, ended) = decode(&body);
        assert_eq!(data.lines().count(), 501);
        assert!(chunks > 4 && chunks < 20, "{chunks} chunks");
        assert!(ended);
    }

    #[test]
    fn leaves_a_failed_export_incomplete() {
        let mut rows: Vec<_> = (0..200).map(parcel).collect();
        rows.push(Err("database gone".to_string()));
        rows.push(parcel(999));
        let (result, _, body) = run(Version::Http11, rows);
        assert!(matches!(result, Err(ExportError::Row(e)) if e == "database gone"));
        let (data, _, ended) = decode(&body);
        assert!(!ended, "the body claims to be complete");
        assert!(data.contains("CL-0,Oslo") && !data.contains("CL-999"));
    }

    #[test]
    fn sends_rows_before_the_last_one_exists() {
        let mut output = Vec::new();
        let mut made = 0;
        let rows = std::iter::from_fn(|| {
            made += 1;
            (made <= 300).then(|| if made < 300 { parcel(made) } else { panic!("stop") })
        });
        let stopped = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| export(&mut output, Version::Http11, rows)));
        assert!(stopped.is_err());
        assert!(output.len() > 2000, "only {} bytes were sent", output.len());
    }

    #[test]
    fn reports_an_error_of_an_older_client_export() {
        let (result, _, _) = run(Version::Http10, vec![Err("database gone".to_string())]);
        assert!(matches!(result, Err(ExportError::Row(_))));
    }

    #[test]
    fn reports_a_write_error() {
        for version in [Version::Http10, Version::Http11] {
            let mut room = [0; 90];
            let result = export(&mut &mut room[..], version, (0..3).map(parcel));
            assert!(matches!(result, Err(ExportError::Io(_))));
        }
    }
}
