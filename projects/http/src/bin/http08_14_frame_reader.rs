use std::io::{self, Read};

const DATA: u8 = 0;
const END_STREAM: u8 = 0x1;

struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_be_bytes([0, l0, l1, l2]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]) & 0x7fff_ffff,
    }
}

#[derive(Debug, PartialEq)]
enum FrameError {
    FrameSize,    // FRAME_SIZE_ERROR
    Protocol,     // PROTOCOL_ERROR
    StreamClosed, // STREAM_CLOSED
    CutOff,
    Io(io::ErrorKind),
}

fn read_bodies(input: &mut impl Read, max_frame: u32) -> Result<Vec<(u32, Vec<u8>)>, FrameError> {
    todo!()
}

fn main() {
    let bytes = [
        0, 0, 3, 0, 0, 0, 0, 0, 1, b'C', b'L', b'-',
        0, 0, 2, 0, 1, 0, 0, 0, 3, b'o', b'k',
        0, 0, 4, 0, 1, 0, 0, 0, 1, b'4', b'8', b'2', b'1',
    ];
    match read_bodies(&mut &bytes[..], 16_384) {
        Ok(bodies) => {
            for (stream, body) in bodies {
                println!("{stream}: {}", String::from_utf8_lossy(&body));
            }
        }
        Err(error) => println!("{error:?}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // Hands out a few bytes at a time, then ends or fails.
    struct Chunks { bytes: Vec<u8>, at: usize, step: usize, failure: Option<io::ErrorKind>, calls: u32 }

    impl Read for Chunks {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            self.calls += 1;
            assert!(self.calls < 1000, "the reader keeps reading after the end");
            let n = self.step.min(buf.len()).min(self.bytes.len() - self.at);
            if n == 0 && !buf.is_empty() && let Some(kind) = self.failure {
                return Err(kind.into());
            }
            buf[..n].copy_from_slice(&self.bytes[self.at..self.at + n]);
            self.at += n;
            Ok(n)
        }
    }

    fn frame(kind: u8, flags: u8, stream: u32, payload: &str) -> Vec<u8> {
        let mut out = (payload.len() as u32).to_be_bytes()[1..].to_vec();
        out.extend([kind, flags]);
        out.extend(stream.to_be_bytes());
        out.extend(payload.bytes());
        out
    }

    fn read(bytes: Vec<u8>, step: usize, max: u32) -> Result<Vec<(u32, String)>, FrameError> {
        let mut input = Chunks { bytes, at: 0, step, failure: None, calls: 0 };
        let bodies = read_bodies(&mut input, max)?;
        Ok(bodies.into_iter().map(|(stream, body)| (stream, String::from_utf8(body).unwrap())).collect())
    }

    fn done(list: &[(u32, &str)]) -> Result<Vec<(u32, String)>, FrameError> {
        Ok(list.iter().map(|&(stream, body)| (stream, body.to_string())).collect())
    }

    fn mixed() -> Vec<u8> {
        [frame(0, 0, 1, "CL-"), frame(0, 0, 3, "NOR"), frame(0, 0, 5, "open"), frame(0, 1, 3, "TH"), frame(0, 1, 1, "4821")].concat()
    }

    #[test]
    fn joins_interleaved_streams_in_the_order_they_end() {
        assert_eq!(read(mixed(), 64, 100), done(&[(3, "NORTH"), (1, "CL-4821")]));
    }

    #[test]
    fn takes_input_cut_anywhere() {
        for step in [1, 2, 7, 10] {
            assert_eq!(read(mixed(), step, 100), done(&[(3, "NORTH"), (1, "CL-4821")]), "{step}");
        }
    }

    #[test]
    fn skips_other_frames_and_flags() {
        let bytes = [frame(4, 0, 0, "abcdef"), frame(1, 1, 1, "head"), frame(0, 0xf6, 1, "a"), frame(0xee, 1, 1, "??"), frame(0, 0x41, 1, "")];
        assert_eq!(read(bytes.concat(), 64, 100), done(&[(1, "a")]));
    }

    #[test]
    fn ignores_the_reserved_bit() {
        let bytes = [frame(0, 0, 0x8000_0007, "a"), frame(0, 1, 7, "b")].concat();
        assert_eq!(read(bytes, 64, 100), done(&[(7, "ab")]));
    }

    #[test]
    fn refuses_a_frame_over_the_limit() {
        assert_eq!(read(frame(0, 1, 1, "1234"), 64, 4), done(&[(1, "1234")]));
        assert_eq!(read(frame(0, 1, 1, "12345"), 64, 4), Err(FrameError::FrameSize));
        assert_eq!(read(frame(4, 0, 0, "12345"), 64, 4), Err(FrameError::FrameSize));
        let header_only = vec![0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 1];
        assert_eq!(read(header_only, 64, 4), Err(FrameError::FrameSize));
    }

    #[test]
    fn refuses_data_on_stream_zero() {
        assert_eq!(read(frame(0, 0, 0, "a"), 64, 100), Err(FrameError::Protocol));
    }

    #[test]
    fn refuses_data_after_the_end() {
        let bytes = [frame(0, 1, 1, "a"), frame(0, 0, 1, "b")].concat();
        assert_eq!(read(bytes, 64, 100), Err(FrameError::StreamClosed));
    }

    #[test]
    fn notices_a_cut_frame() {
        let whole = frame(0, 1, 1, "abc");
        for end in [1, 8, 9, 11] {
            assert_eq!(read(whole[..end].to_vec(), 64, 100), Err(FrameError::CutOff), "{end}");
        }
        assert_eq!(read(Vec::new(), 64, 100), done(&[]));
    }

    #[test]
    fn passes_other_errors_on() {
        for bytes in [Vec::new(), vec![0, 0, 1]] {
            let failure = Some(io::ErrorKind::ConnectionReset);
            let mut input = Chunks { bytes, at: 0, step: 64, failure, calls: 0 };
            let result = read_bodies(&mut input, 100);
            assert_eq!(result, Err(FrameError::Io(io::ErrorKind::ConnectionReset)));
        }
    }
}
