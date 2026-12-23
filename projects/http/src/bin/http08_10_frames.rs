#[derive(Debug, PartialEq)]
struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_le_bytes([l0, l1, l2, 0]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]),
    }
}

fn main() {
    let header = parse_header(&[0, 0, 13, 0, 1, 0, 0, 0, 1]);
    println!("length {} type {}", header.length, header.kind);
    println!("flags {} stream {}", header.flags, header.stream);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn header(length: u32, kind: u8, flags: u8, stream: u32) -> FrameHeader {
        FrameHeader { length, kind, flags, stream }
    }

    #[test]
    fn reads_a_data_frame() {
        assert_eq!(parse_header(&[0, 0, 13, 0, 1, 0, 0, 0, 1]), header(13, 0, 1, 1));
    }

    #[test]
    fn reads_all_three_length_bytes() {
        assert_eq!(parse_header(&[1, 2, 3, 1, 4, 0, 0, 1, 5]), header(0x010203, 1, 4, 261));
    }

    #[test]
    fn ignores_the_reserved_bit() {
        assert_eq!(parse_header(&[0, 0, 0, 4, 0, 0x80, 0, 0, 0]), header(0, 4, 0, 0));
        assert_eq!(parse_header(&[0, 0, 0, 0, 0, 0xff, 0xff, 0xff, 0xff]), header(0, 0, 0, 0x7fff_ffff));
    }
}
