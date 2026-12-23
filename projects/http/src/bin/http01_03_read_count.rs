use std::io::{self, Read};

fn next_scan(input: &mut impl Read, buffer: &mut [u8]) -> io::Result<Vec<u8>> {
    input.read(buffer)?;
    Ok(buffer.to_vec())
}

fn main() -> io::Result<()> {
    let mut buffer = [0; 16];
    for mut input in [&b"CL-4821@NORTH"[..], &b"CL-7@SOUTH"[..]] {
        let scan = next_scan(&mut input, &mut buffer)?;
        println!("{:?}", String::from_utf8_lossy(&scan));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_just_the_scan() {
        let mut buffer = [0; 64];
        let mut input: &[u8] = b"CL-4821@NORTH";
        assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"CL-4821@NORTH");
    }

    #[test]
    fn leaves_the_previous_scan_behind() {
        let mut buffer = [0; 64];
        let mut first: &[u8] = b"CL-4821@NORTH";
        next_scan(&mut first, &mut buffer).unwrap();
        let mut second: &[u8] = b"CL-7@SOUTH";
        assert_eq!(next_scan(&mut second, &mut buffer).unwrap(), b"CL-7@SOUTH");
    }

    #[test]
    fn returns_nothing_when_nothing_arrives() {
        let mut buffer = [b'x'; 8];
        let mut input: &[u8] = b"";
        assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"");
    }

    #[test]
    fn takes_no_more_than_the_buffer_holds() {
        let mut buffer = [0; 4];
        let mut input: &[u8] = b"CL-4821";
        assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"CL-4");
        assert_eq!(input, b"821");
    }
}
