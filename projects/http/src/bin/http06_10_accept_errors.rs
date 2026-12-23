use std::io;

fn run<S>(
    incoming: impl IntoIterator<Item = io::Result<S>>,
    mut handle: impl FnMut(S) -> io::Result<()>,
) -> Vec<io::ErrorKind> {
    let mut log = Vec::new();
    let serve_all = || -> io::Result<()> {
        for client in incoming {
            handle(client?)?;
        }
        Ok(())
    };
    if let Err(error) = serve_all() {
        log.push(error.kind());
    }
    log
}

fn main() {
    let incoming = [Ok("CL-4821"), Err(io::ErrorKind::ConnectionAborted.into()), Ok("CL-7")];
    let log = run(incoming, |code| {
        println!("serving {code}");
        Ok(())
    });
    println!("{log:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::ErrorKind::{BrokenPipe, ConnectionAborted, TimedOut};

    fn serve(incoming: Vec<io::Result<u32>>) -> (Vec<u32>, Vec<io::ErrorKind>) {
        let mut served = Vec::new();
        let log = run(incoming, |client| {
            served.push(client);
            if client == 0 { Err(BrokenPipe.into()) } else { Ok(()) }
        });
        (served, log)
    }

    #[test]
    fn serves_every_client() {
        assert_eq!(serve(vec![Ok(1), Ok(2)]), (vec![1, 2], vec![]));
    }

    #[test]
    fn goes_on_after_a_failed_accept() {
        let incoming = vec![Err(ConnectionAborted.into()), Ok(2)];
        assert_eq!(serve(incoming), (vec![2], vec![ConnectionAborted]));
    }

    #[test]
    fn goes_on_after_a_failed_client() {
        assert_eq!(serve(vec![Ok(0), Ok(2)]), (vec![0, 2], vec![BrokenPipe]));
    }

    #[test]
    fn logs_every_error_in_order() {
        let incoming = vec![Ok(0), Err(TimedOut.into()), Err(TimedOut.into()), Ok(4)];
        assert_eq!(serve(incoming), (vec![0, 4], vec![BrokenPipe, TimedOut, TimedOut]));
    }
}
